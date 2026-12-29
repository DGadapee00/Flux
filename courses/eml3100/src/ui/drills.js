import { balances, boundaries, drill, kinds, terms } from '../data/drills.js';

const options = names => names.map((name, i) => `<option value="${i}">${name}</option>`).join('');
const choices = (name, labels) => `<div class="drill-options">${labels.map((label, i) =>
  `<label><input type="checkbox" name="${name}" value="${i}"> ${label}</label>`).join('')}</div>`;
const setsEqual = (selection, wanted) => selection.length === wanted.length && wanted.every(i => selection.includes(String(i)));

function tableView({ pressures, rows, headings, hUnit, pUnit }) {
  return `<table><caption>Specific enthalpy · ${hUnit} · IF97 reference</caption>
    <thead><tr><th>${pUnit}</th>${headings.map(h => `<th>${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((row, i) => `<tr><th scope="row"><label><input type="checkbox" name="row" value="${i}"> ${pressures[i]}</label></th>
      ${row.map(v => `<td>${v.toFixed(2)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

export function mountDrills(currentLab, openLab) {
  const panel = document.createElement('dialog');
  panel.id = 'drills';
  panel.setAttribute('aria-labelledby', 'drill-title');
  panel.innerHTML = `<header><h2 id="drill-title">Solve by hand</h2><button type="button" class="btn" data-close>Close</button></header>
    <div class="drill-options"><select aria-label="Exercise">${options(kinds)}</select>
    <select aria-label="Units">${options(['SI', 'English'])}</select><button class="btn" data-next>New values</button></div>
    <form></form>`;
  document.body.append(panel);
  const [kind, units] = panel.querySelectorAll('select');
  const form = panel.querySelector('form');
  const labs = ['balance', 'piston', 'devices', null, 'phase', 'phase', 'phase', 'stirling'];
  let seed = 0;
  let task;
  let lastLab;
  function show() {
    task = drill(+kind.value, units.value === '1', seed);
    const setup = task.table ? tableView(task.table) :
      `<p>Sketch a boundary on paper. Mark each transfer across it.</p>
      <label>System <select name="boundary"><option value="">Choose a boundary</option>${options(boundaries)}</select></label>
      <fieldset><legend>What crosses the boundary?</legend>${choices('flow', terms)}</fieldset>
      <label>Energy balance <select name="balance"><option value="">Choose an equation</option>${options(balances)}</select></label>`;
    form.innerHTML = `<p>${task.prompt}</p>${setup}
      <div class="drill-fields">${task.fields.map((f, i) =>
        `<label>${f.label}<input type="number" step="any" inputmode="decimal" name="v${i}"></label>`).join('')}</div>
      <small>${task.table ? 'Use two decimal places for enthalpy.' : 'Use at least four significant figures for calculated values.'}</small>
      <div class="drill-options"><button class="btn accent">Check work</button>
      <button type="button" class="btn" data-solution>Show solution</button>
      ${labs[kind.value] ? '<button type="button" class="btn" data-lab>Related lab ↗</button>' : ''}</div>
      <div role="status"></div>`;
    panel.scrollTop = 0;
  }
  const feedback = message => {
    const status = form.querySelector('[role=status]');
    status.textContent = message;
    status.scrollIntoView({ block: 'nearest' });
  };
  function solution(prefix) {
    const setup = task.table ? '' : `${boundaries[task.boundary]} · ${task.flows.map(i => terms[i]).join(', ')}. ${balances[task.balance]}. ${task.outline} `;
    feedback(prefix + setup + task.solution);
  }
  form.onsubmit = e => {
    e.preventDefault();
    const data = new FormData(form);
    if (task.table) {
      const i = task.table.i;
      if (!setsEqual(data.getAll('row'), [i, i + 1])) return feedback('Choose the nearest pressure below and above the target.');
    } else {
      if (data.get('boundary') !== String(task.boundary)) return feedback('Does mass cross your boundary? If so, does the amount inside change?');
      if (!setsEqual(data.getAll('flow'), task.flows)) return feedback(task.outline);
      if (data.get('balance') !== String(task.balance)) return feedback('Look for a change in stored energy, a steady flow rate or a complete cycle. Which terms remain?');
    }
    for (const [i, f] of task.fields.entries()) {
      const value = data.get('v' + i);
      if (!value || Math.abs(+value - f.value) > Math.abs(f.value) * f.tolerance) {
        form.elements['v' + i].focus();
        return feedback(`Check ${f.label}. ${f.hint}`);
      }
    }
    solution('Correct. ');
  };
  form.oninput = () => { form.querySelector('[role=status]').textContent = ''; };
  // Keep course hotkeys from switching labs while a drill is in progress.
  panel.onkeydown = e => e.stopPropagation();
  panel.onclick = e => {
    if (e.target.hasAttribute('data-close')) panel.close();
    if (e.target.hasAttribute('data-next')) { seed++; show(); }
    if (e.target.hasAttribute('data-solution')) solution('');
    if (e.target.hasAttribute('data-lab')) { panel.close(); openLab(labs[kind.value]); }
  };
  kind.onchange = units.onchange = show;
  document.getElementById('btn-drills').onclick = () => {
    const lab = currentLab();
    if (lab !== lastLab) {
      lastLab = lab;
      kind.value = String(({ piston: 1, devices: 2, nozzle: 2, heater: 3, manometer: 4,
        'real-gas': 4, phase: 5, ts: 6, efficiency: 2, stirling: 7, carnot: 7 })[lab] ?? 0);
      show();
    }
    panel.showModal();
  };
}
