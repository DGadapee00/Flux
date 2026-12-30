/**
 * A lab whose solution is its main picture. It runs as soon as it opens, has no second small graph,
 * and keeps its numerical check off the page: `verify(s, c)` is for labs-check.
 * Each course passes its own `defineLab`: `createDefineScene(defineLab)`.
 */
import { advance, newRun, rebase } from './run.js';

const id = (lab, key) => `${lab}-${key}`;

/** Sliders as `[key, label, [min, max, step], css colour]`, where the range may be a function of the state, and buttons as `[key, label]`.
 * `choices` are lists to pick from, as `[key, label, [[value, text], …]]`.
 * A fifth entry marks a slider that runs over log₁₀ of an SI value. It is the factor from SI to the unit in the label, which the number box shows.
 * On the physics shell it is the base instead: 10, or `[10, size]`, where `size` is one unit of the label in SI. */
function controls(spec) {
  return `<div class="scene-chips" id="scene-chips" role="group" aria-label="Scenario"></div>${(spec.choices || [])
    .map(([key, label, list]) => `<label class="field" id="${id(spec.id, key)}-field"><span>${label}</span><select id="${id(spec.id, key)}">${list.map(([v, text]) => `<option value="${v}">${text}</option>`).join('')}</select></label>`)
    .join('')}${spec.sliders
    .map(([key, label, range, hue, log]) => [key, label, ...(typeof range === 'function' ? [0, 1, 0.01] : range), hue, log])
    .map(([key, label, lo, hi, step, hue, log]) => `<label class="field" id="${id(spec.id, key)}-field"${hue ? ` style="--hue:${hue}"` : ''}><span>${label}</span><div class="slider-row"><input type="range" id="${id(spec.id, key)}" min="${lo}" max="${hi}" step="${step}" value="${lo}"${log ? ` data-log="${[].concat(log)[0]}"${Array.isArray(log) ? ` data-box-scale="${log[1]}"` : ''}` : ''} /></div></label>`)
    .join('')}<div class="scene-row">${spec.moves === false ? '' : `<button type="button" class="btn" id="${id(spec.id, 'play')}">Pause</button><button type="button" class="btn" id="${id(spec.id, 'slow')}" aria-pressed="false">¼ speed</button>`}${(spec.switches || [])
    .map(([key, label]) => `<button type="button" class="btn" id="${id(spec.id, key)}" aria-pressed="true">${label}</button>`)
    .join('')}</div>${spec.note ? `<p class="tiny">${spec.note}</p>` : ''}${spec.figure || ''}`;
}

export const createDefineScene = (defineLab) => function defineScene(spec) {
  const { scenarios, model } = spec;
  const el = (key) => document.getElementById(id(spec.id, key));
  const read = (s, key) => (spec.get ? spec.get(s, key) : s[key]);
  return defineLab({
    live: true,
    orbit: typeof spec.scene.views === 'function' || Object.values(spec.scene.views).some((v) => !v.flat),
    applyScenario(name, s) {
      const sc = scenarios.find((x) => x.id === name) || scenarios[0];
      const { id: scenarioId, name: _n, short: _s, run, ...values } = structuredClone(sc);
      Object.assign(s, values, { scenarioId, run: newRun({ ...spec.run, ...run }), show: values.show || s.show || Object.fromEntries((spec.switches || []).map(([k]) => [k, true])) });
    },
    defaultState() {
      const s = {};
      this.applyScenario(scenarios[0].id, s);
      return s;
    },
    controls: () => controls(spec),
    bind(api) {
      for (const [key] of spec.sliders) {
        el(key).addEventListener('input', (e) => {
          const s = api.slice();
          // Mid-motion the body carries on from where it is. Paused, the same release is redrawn.
          if (model && s.run.playing && !spec.fixed?.(s)) rebase(s, model);
          if (spec.set) spec.set(s, key, Number(e.target.value));
          else s[key] = Number(e.target.value);
          s.run.stopAt = null;
          s.run.touched = true;
          api.bump(false);
        });
      }
      for (const [key] of spec.choices || []) {
        el(key).addEventListener('change', (e) => {
          const s = api.slice();
          if (spec.set) spec.set(s, key, e.target.value);
          else s[key] = e.target.value;
          s.run.stopAt = null;
          s.run.touched = true;
          api.bump(false);
        });
      }
      el('play')?.addEventListener('click', () => {
        api.toggleSweep();
      });
      el('slow')?.addEventListener('click', () => {
        const { run } = api.slice();
        run.rate = run.rate === 0.25 ? 1 : 0.25;
        api.bump(false);
      });
      for (const [key] of spec.switches || []) el(key).addEventListener('click', () => api.toggleShow(key));
    },
    syncControls(s) {
      for (const [key, , range] of spec.sliders) {
        const input = el(key);
        const on = !spec.hidden?.(s, key);
        el(`${key}-field`).hidden = !on;
        // A hidden slider keeps its own range. Stretched to fit a scenario that does not use it, its steps would no longer be round.
        if (!on) continue;
        if (typeof range === 'function') {
          const [min, max, step] = range(s).map(String);
          // A fractional step was freed when the number box was added, so a typed or preset value is kept exactly.
          if (input.max !== max || input.min !== min) Object.assign(input, { min, max });
          if (input.step !== 'any' && input.step !== step) input.step = step;
        }
        const value = read(s, key);
        if (input === document.activeElement && Math.abs(Number(input.value) - value) < 1e-9) continue;
        // Steps count from the lower end, so an odd lower end would pull every later value off.
        if (value < Number(input.min)) Object.assign(input, { min: String(value), step: 'any' });
        if (value > Number(input.max)) input.max = String(value);
        input.value = String(value);
      }
      for (const [key] of spec.choices || []) {
        el(`${key}-field`).hidden = !!spec.hidden?.(s, key);
        el(key).value = read(s, key);
      }
      if (el('play')) el('play').textContent = s.run.playing ? 'Pause' : 'Play';
      el('slow')?.setAttribute('aria-pressed', String(s.run.rate === 0.25));
      for (const [key] of spec.switches || []) el(key).setAttribute('aria-pressed', String(s.show[key] !== false));
    },
    recompute(s, c) {
      for (const key of Object.keys(c)) delete c[key];
      Object.assign(c, this.compute(s));
    },
    tick: (dt, s) => (model ? advance(s, dt, model) : false),
    enter(ctx, h) {
      ctx.grid.group.visible = false;
      h.stage.group.visible = true;
    },
    exit(ctx, h) {
      h.stage.group.visible = false;
    },
    plot: () => null,
    readout: () => '',
    ...spec,
    hint: spec.hint,
  });
};

/** A row of the live equation, in its term's colour. */
export const term = (name, value, color = '') => `<div class="row"><span class="k">${name}</span><span class="v"${color ? ` style="color:${color}"` : ''}>${value}</span></div>`;
export const total = (name, value) => `<div class="row sum"><span class="k">${name}</span><span class="v">${value}</span></div>`;
