import { sceneScale, workPlane, lenLabel, PLANE_AXES } from '@flux/core/scene3d/frame.js';
import { setLawEl, prose, mathText, escapeHTML } from './shared.js';

// The phone layout's breakpoint, as in styles/mobile.css.
const PHONE =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(max-width: 720px), (max-height: 560px) and (orientation: landscape)')
    : { matches: false };

/**
 * The physics HUD: unit picker, lab tabs, scenario box, sliders, the equation panel and the keys list.
 * The course passes its catalog; this module names no course and no chapter.
 *
 * @param {object} api What main.js offers the HUD (setExam, setLab, setScenario, toggleShow, …).
 * @param {object} catalog
 * @param {object[]} catalog.exams The unit list.
 * @param {(id: string) => object|undefined} catalog.examById
 * @param {(exam: object) => string} catalog.examLabel Short: "Exam 4".
 * @param {(exam: object) => string} catalog.examLongLabel Long: "Exam 4 · Circuits · Fri 10/9".
 * @param {Record<string, { title?: string, app?: boolean }>} catalog.labMeta
 * @param {string} catalog.code Course code, printed under FLUX.
 * @param {string} catalog.homeId Unit shown before one is mounted.
 * @param {string} [catalog.unitName] What the course calls a unit, for the keys list. Default "unit".
 * @param {(exam: object) => string} [catalog.examNote] Extra text for a unit: its tooltip and the sub-title ("Sec 4").
 * @param {Record<string, (canvas: HTMLCanvasElement, plot: object) => void>} [catalog.plots] Mini-plot drawers by plot.type.
 * @param {{ reset(): void }} [catalog.labPanel] Called each time a lab mounts, for a panel only some labs have.
 * @param {Record<string, [string, string]>} [catalog.keyActions] Key, text for a lab's key actions, beyond reset.
 */
export function createHUD(api, catalog) {
  const { exams: EXAMS, examById, examLabel, examLongLabel, labMeta: LAB_META, code, homeId } = catalog;
  const examNote = catalog.examNote || (() => '');
  const unitName = catalog.unitName || 'unit';
  const $ = (id) => document.getElementById(id);
  let lawKey = '';
  let mountedId = '';
  /** Refreshers for the typed boxes beside each slider, rebuilt whenever a lab mounts. */
  const sliderBoxes = [];

  function setLaw(lines) {
    const key = (lines || []).join('\n');
    if (key === lawKey) return;
    lawKey = key;
    const el = $('law-line');
    el.style.fontSize = '';
    setLawEl(el, lines);
    // A long law ("f > 0 concave, f < 0 convex") used to run off the panel behind a hidden scrollbar.
    // Shrink it until it fits, down to 70%, rather than cut it off.
    for (let fs = 94; el.scrollWidth > el.clientWidth + 1 && fs >= 70; fs -= 6) el.style.fontSize = `${fs}%`;
  }

  let scenarioList = [];
  let blind = false;

  /**
   * A preset's name often states its result ("Convex — always virtual, reduced", "Charge outside
   * (Φ → 0)"). That is a fine caption while exploring, and a give-away while a problem is unsolved,
   * so blind mode keeps only the setup half of the name.
   */
  function neutralName(name) {
    return String(name)
      .split(' — ')[0]
      .replace(/\s*\([^)]*[→=][^)]*\)/g, '')
      .trim();
  }

  function fillScenarios(lab) {
    scenarioList = !lab ? [] : typeof lab.scenarios === 'function' ? lab.scenarios() : lab.scenarios || [];
    const opts = scenarioList.map((s) => `<option value="${s.id}">${blind ? neutralName(s.name) : s.name}</option>`);
    // Not presets, so not pickable: they only name what is on screen when no preset matches it.
    opts.push('<option value="__problem" disabled>This problem’s setup</option>');
    opts.push('<option value="__custom" disabled>Custom setup</option>');
    $('scenario').innerHTML = opts.join('');
    $('scenario').closest('label').hidden = scenarioList.length === 0;
  }

  /** What the Scenario box should say: the preset, or that the setup is a problem's or your own. */
  function scenarioValue(state) {
    if (state?.custom) return '__custom';
    if (state?.problemId) return '__problem';
    return state?.scenarioId || null;
  }

  function syncScenario(state) {
    const want = scenarioValue(state);
    if (want && $('scenario').value !== want) $('scenario').value = want;
  }

  /**
   * Keep the selected tab on screen. Both strips scroll sideways on a phone and neither fits, so a
   * freshly rendered strip can easily be showing everything except where you are.
   */
  function revealActive(el) {
    const on = el?.querySelector('.active');
    if (!on) return;
    /*
     * Measured with rects, not offsetLeft: offsetLeft is relative to the offsetParent, which here
     * is the header, not the strip. Using it scrolled the strip by however far along the header the
     * strip happened to start — putting the selected exam off screen rather than into view.
     */
    const box = el.getBoundingClientRect();
    const tab = on.getBoundingClientRect();
    const pad = 12;
    const left = tab.left - box.left + el.scrollLeft - pad;
    const right = left + tab.width + pad * 2;
    if (left < el.scrollLeft) el.scrollLeft = Math.max(0, left);
    else if (right > el.scrollLeft + el.clientWidth) el.scrollLeft = right - el.clientWidth;
  }

  /*
   * A landscape phone keeps the header on one row, too narrow for the full line ("Exam 4 · Circuits
   * & magnetism · Fri 10/9"), so the picker shows "Exam 4". Everywhere else it has the room: a
   * portrait phone gives the picker a row of its own (mobile.css).
   */
  const compact = typeof matchMedia === 'function' ? matchMedia('(min-width: 721px) and (max-height: 560px) and (orientation: landscape), (max-width: 720px) and (orientation: landscape)') : null;
  const portraitPhone = typeof matchMedia === 'function' ? matchMedia('(max-width: 720px) and (orientation: portrait)') : null;
  let pickerExam = null;

  function renderExamPicker(examId) {
    pickerExam = examId;
    const sel = $('exam-select');
    if (!sel) return;
    const short = !!compact?.matches;
    sel.innerHTML = EXAMS.map((e) => {
      // A portrait phone's picker is a row to itself but at 16px type: the weekday is what gives.
      const label = short
        ? examLabel(e)
        : portraitPhone?.matches
          ? [examLabel(e), e.title, e.date && e.date.replace(/^\w+\s+/, '')].filter(Boolean).join(' · ')
          : examLongLabel(e);
      const note = examNote(e);
      return `<option value="${e.id}" title="${escapeHTML(examLongLabel(e))}${note ? ` · ${escapeHTML(note)}` : ''}">${escapeHTML(label)}</option>`;
    }).join('');
    sel.value = examId;
  }
  compact?.addEventListener?.('change', () => pickerExam && renderExamPicker(pickerExam));
  portraitPhone?.addEventListener?.('change', () => pickerExam && renderExamPicker(pickerExam));

  function renderLabTabs(exam, labId) {
    const labs = exam?.labs || [];
    const tab = (id) => {
      const on = id === labId;
      const title = LAB_META[id]?.title || id;
      // An application (a real device built from the chapters' physics) is marked, so it reads as
      // "see it used" rather than one more concept.
      const app = LAB_META[id]?.app;
      const tip = app ? ' title="Application: a real device built from these chapters"' : '';
      return `<button type="button" class="tab${app ? ' app' : ''}${on ? ' active' : ''}" data-lab="${id}" role="tab" aria-selected="${on}"${tip}>${title}</button>`;
    };
    // Concept labs first; the devices get a labelled row of their own, so a long list stays readable.
    const apps = labs.filter((id) => LAB_META[id]?.app);
    const built =
      labs.filter((id) => !LAB_META[id]?.app).map(tab).join('') +
      (apps.length ? `<span class="tab-group" aria-hidden="true">Devices</span>${apps.map(tab).join('')}` : '');
    // Unbuilt labs stay visible so the exam's full scope is on screen.
    const soon = (exam?.coming || [])
      // "soon" is written out: a title only shows on hover, so on a phone the tab just looked broken.
      .map((t) => `<button type="button" class="tab soon" disabled aria-label="${t}, not built yet">${t}<span class="soon-tag" aria-hidden="true">soon</span></button>`)
      .join('');
    $('lab-tabs').innerHTML = built + soon;
    revealActive($('lab-tabs'));
  }

  function renderToggles(lab, state) {
    const host = $('toggle-host');
    const items = lab?.toggles || [];
    host.innerHTML = items
      .map((t) => {
        const on = !!state?.show?.[t.key];
        return `<button type="button" class="toggle${on ? ' active' : ''}" data-key="${t.key}" aria-pressed="${on}"><span class="toggle-dot"></span> ${t.label}</button>`;
      })
      .join('');
  }

  function renderLegend(lab) {
    const host = $('legend-host');
    const L = lab?.legend;
    // The legend sits over the bottom-left corner; the equation panel stops short of it.
    document.body.classList.toggle('has-legend', !!L);
    if (!L) {
      host.innerHTML = '';
      host.hidden = true;
      return;
    }
    host.hidden = false;
    host.innerHTML = `<div class="hud legend" id="legend">
        <div class="legend-title">${L.title}</div>
        <div class="legend-bar${L.barClass ? ' ' + L.barClass : ''}"></div>
        <div class="legend-row"><span>${L.low}</span><span>${L.high}</span></div>
      </div>`;
  }

  /**
   * Give every slider a box you can type an exact value into. A slider is good for sweeping and bad
   * for matching a number in a problem, so the box writes straight into the same input — widening
   * the slider's range when the problem asks for a value it could not otherwise reach.
   *
   * A log slider (`data-log="10"`) holds an exponent, so its box shows base^value instead, divided
   * by `data-box-scale` to read in the unit the label uses (1e-3 for mm, 1e3 for kPa).
   */
  function enhanceSliders(host) {
    for (const row of host.querySelectorAll('.slider-row')) {
      const range = row.querySelector("input[type='range']");
      // Some labs build their own box beside the slider; a second one would only disagree with it.
      if (!range || row.querySelector(".slider-num, input[type='number']")) continue;
      /*
       * A lab writes a problem's value straight into range.value. Past the slider's end the browser
       * clamps it, and the readout (+200 μC) and the box (5) then disagree. Widening the range on
       * the way in keeps the slider, its label and its box on the same number.
       */
      const valueProp = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
      Object.defineProperty(range, 'value', {
        configurable: true,
        get() {
          return valueProp.get.call(this);
        },
        set(v) {
          const n = Number(v);
          if (Number.isFinite(n)) {
            if (n < Number(this.min)) this.min = String(n);
            if (n > Number(this.max)) this.max = String(n);
          }
          valueProp.set.call(this, v);
        },
      });
      const step = Number(range.step);
      const base = Number(range.dataset.log) || 0;
      const k = Number(range.dataset.boxScale) || 1;
      const toBox = (v) => (base ? base ** v / k : v);
      // A clock or other running value can ask for fewer figures, so the box stays readable.
      const prec = Number(range.dataset.boxPrecision) || (base ? 4 : 6);
      const fromBox = (b) => (base ? Math.log(b * k) / Math.log(base) : b);
      // Fractional steps become continuous, so a typed value is never snapped back to the grid.
      // Whole-number steps (piece counts, turns) stay discrete.
      if (Number.isFinite(step) && step > 0 && step < 1) range.step = 'any';
      const box = document.createElement('input');
      box.type = 'number';
      box.className = 'slider-num';
      box.step = !base && Number.isFinite(step) && step > 0 ? String(step) : 'any';
      box.setAttribute('aria-label', range.dataset.boxUnit ? `Exact value in ${range.dataset.boxUnit}` : 'Exact value');
      if (range.dataset.boxUnit) box.title = range.dataset.boxUnit;
      const show = () => {
        if (box !== document.activeElement) box.value = String(Number(toBox(Number(range.value)).toPrecision(prec)));
      };
      show();
      box.addEventListener('input', () => {
        const b = Number(box.value);
        if (box.value === '' || !Number.isFinite(b) || (base && b <= 0)) return;
        const v = fromBox(b);
        if (v < Number(range.min)) range.min = String(v);
        if (v > Number(range.max)) range.max = String(v);
        range.value = String(v);
        range.dispatchEvent(new Event('input', { bubbles: true }));
      });
      range.addEventListener('input', show);
      row.appendChild(box);
      sliderBoxes.push(show);
    }
  }

  function mount(lab, exam, state) {
    const examId = exam?.id || homeId;
    const labId = lab?.id || '';
    renderExamPicker(examId);
    renderLabTabs(exam, labId);
    /*
     * Two spans so the phone can drop the first. The exam itself is named in the picker; the
     * chapter range is the part that is not on screen anywhere else.
     */
    const note = exam ? examNote(exam) : '';
    $('brand-sub').innerHTML = note
      ? `<span class="sub-course">${escapeHTML(code)} · </span><span class="sub-ch">${escapeHTML(note)}</span>`
      : `<span class="sub-course">${escapeHTML(code)}</span>`;
    $('setup-hint').innerHTML = mathText(lab?.hint || exam?.coming?.join(' · ') || '');
    mountedLab = lab || null;
    renderKeys();
    fillScenarios(lab);
    lawKey = '';
    catalog.labPanel?.reset();

    const host = $('lab-controls');
    // The graph may be sitting in the last lab's controls (a phone's plot slot): bring it home first.
    const plotCanvas = $('mini-plot');
    if (plotCanvas && host.contains(plotCanvas)) $('insight').after(plotCanvas);
    if (!lab) {
      const coming = (exam?.coming || []).join(', ') || 'coming next';
      host.innerHTML = `<p class="tiny">The ${coming} labs aren’t built yet. The practice problems for this unit are ready: press <b>P</b> or use Practice.</p>`;
      mountedId = '';
      renderToggles(null);
      renderLegend(null);
      return;
    }
    host.innerHTML = lab.controls();
    sliderBoxes.length = 0;
    lab.bind(api);
    enhanceSliders(host);
    mountedId = lab.id;
    renderToggles(lab, state);
    renderLegend(lab);
    syncScenario(state);
    // The scene is a canvas; give it a name, and point to where its numbers are written out.
    $('c')?.setAttribute('aria-label', `${lab.title} lab scene. Its values are listed in the equation panel.`);
  }

  $('exam-select')?.addEventListener('change', (e) => {
    Promise.resolve(api.setExam(e.target.value)).catch((err) => {
      console.error(`FLUX: could not open that ${unitName}`, err);
    });
  });
  $('lab-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-lab]');
    if (btn) api.setLab(btn.dataset.lab);
  });
  /*
   * Anything the student does to a lab's controls changes its setup — except the buttons that only
   * animate or reframe. Labs report slider moves in different ways (some as a quiet redraw), so the
   * edit is caught here, where every control lives, rather than trusted to each lab.
   */
  const labHost = $('lab-controls');
  labHost.addEventListener('input', () => api.userEdit?.());
  labHost.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    // A scene lab's chips load presets, and its row of buttons runs the clock and hides parts.
    if (!b || b.disabled || b.closest('.scene-chips, .scene-row') || /sweep|fit|play|focus/i.test(b.id)) return;
    api.userEdit?.();
  });

  $('scenario').addEventListener('change', () => {
    const v = $('scenario').value;
    if (!v.startsWith('__')) api.setScenario(v);
  });
  $('btn-reset-cam').addEventListener('click', () => api.resetCamera());

  /*
   * On a phone the equation panel and Setup cannot both be on screen — there is roughly 400px
   * between the header strips and the readout. They share the bottom sheet and this picks which,
   * with Hide giving the scene the whole screen when the controls are in the way.
   * The switch itself is display:none above 720px, so desktop never sees it and keeps both panels.
   */
  $('sheet-switch').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-sheet]');
    if (!btn) return;
    const mode = btn.dataset.sheet;
    document.body.classList.toggle('show-eq', mode === 'eq');
    document.body.classList.toggle('sheet-hidden', mode === 'hide');
    for (const b of $('sheet-switch').querySelectorAll('button')) {
      const on = b === btn;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    }
  });
  $('toggle-host').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-key]');
    if (btn) api.toggleShow(btn.dataset.key);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('keys').hidden) {
        setKeys(false);
        return;
      }
      api.escape();
      return;
    }
    if (e.target.matches('input, select, textarea')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '?') {
      setKeys($('keys').hidden);
      return;
    }
    if (e.key === 'p' || e.key === 'P') {
      api.togglePractice();
      return;
    }
    if (e.key === 'u' || e.key === 'U') {
      api.toggleUnits();
      return;
    }
    if (e.key === 'n' || e.key === 'N') {
      api.toggleNotes();
      return;
    }
    if (e.key === '[') {
      api.shiftExam(-1);
      return;
    }
    if (e.key === ']') {
      api.shiftExam(1);
      return;
    }
    if (e.key >= '1' && e.key <= '9') {
      api.setLabIndex(Number(e.key) - 1);
      return;
    }
    api.handleKey(e);
  });

  /*
   * Mouse and keyboard, on demand. This used to be a bar along the bottom of every lab, in dim type
   * over the scene, saying the same things on every visit. It is read once; after that it is noise.
   */
  let mountedLab = null;
  let planeLine = '';

  /** What plane a drag runs in, and what one grid square is worth — the scene's legend, in words. */
  function updatePlaneHint(lab) {
    const plane = workPlane();
    const off = PLANE_AXES[plane].off;
    const line = lab?.frame ? `Drags stay in the ${plane} plane (1 square = ${lenLabel(1 / sceneScale())}). Shift-drag moves along ${off}; Alt drops the snap.` : '';
    if (line !== planeLine) {
      planeLine = line;
      if (!$('keys').hidden) renderKeys();
    }
  }

  const ACTION_TEXT = { reset: ['R', 'Reset the view'], ...catalog.keyActions };

  function renderKeys() {
    const el = $('keys');
    if (!el || el.hidden) return;
    const lab = mountedLab;
    const row = (k, t) => `<div class="keys-row"><kbd>${k}</kbd><span>${t}</span></div>`;
    const mouse = [
      lab && lab.orbit === false ? row('Drag', 'Rotation is locked in this lab') : row('Drag', 'Orbit the scene'),
      row('Scroll', 'Zoom'),
    ];
    const seen = new Set();
    const labKeys = Object.values(lab?.keys || {})
      .filter((a) => ACTION_TEXT[a] && !seen.has(a) && seen.add(a))
      .map((a) => row(...ACTION_TEXT[a]));
    el.innerHTML = `<div class="keys-head"><h2>Mouse and keyboard</h2><button type="button" class="pb-x" data-keys-close aria-label="Close">×</button></div>
      ${lab?.hint ? `<p class="keys-hint">${mathText(lab.hint)}</p>` : ''}
      ${planeLine ? `<p class="keys-hint">${escapeHTML(planeLine)}</p>` : ''}
      <div class="keys-list">${mouse.join('')}${labKeys.join('')}
        ${row('P', 'Practice')}${row('N', 'Class notes')}${row('U', 'Units reference')}
        ${row('1–9', `Labs in this ${unitName}`)}${row('[ ]', `Previous or next ${unitName}`)}
        ${row('Esc', 'Close a panel')}${row('?', 'This list')}</div>`;
  }

  function setKeys(on) {
    const el = $('keys');
    el.hidden = !on;
    $('btn-keys').setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) renderKeys();
  }

  $('btn-keys').addEventListener('click', () => setKeys($('keys').hidden));
  $('keys').addEventListener('click', (e) => {
    if (e.target.closest('[data-keys-close]')) setKeys(false);
  });
  document.addEventListener('pointerdown', (e) => {
    if (!$('keys').hidden && !e.target.closest('#keys, #btn-keys')) setKeys(false);
  });

  /**
   * The lab's headline numbers: its readout's first two cells, set larger at the top of the
   * equation panel. The readout strip itself is phone-only now; on a laptop it sat in a band that
   * shrank to 276px at 1024 wide and showed "9…" instead of a number.
   */
  let resultHTML = null;
  function renderResult(html) {
    if (html === resultHTML) return;
    resultHTML = html;
    const el = $('eq-result');
    const tmp = document.createElement('div');
    tmp.innerHTML = html || '';
    const top = [...tmp.querySelectorAll('.cell')].slice(0, 2);
    el.innerHTML = top.map((c) => c.outerHTML).join('');
    el.hidden = top.length === 0;
  }

  function update(state, computed, lab) {
    if (!lab) {
      $('eq-live').innerHTML = '';
      $('readout').innerHTML = '';
      renderResult('');
      $('insight-title').textContent = examById(state.examId)?.title || '';
      $('insight-body').innerHTML = prose((examById(state.examId)?.coming || []).join(', '));
      $('mini-plot').hidden = true;
      return;
    }
    syncScenario(state);
    lab.syncControls(state);
    for (const show of sliderBoxes) show();
    updatePlaneHint(lab);
    document.querySelectorAll('#toggle-host [data-key]').forEach((b) => {
      const on = !!state.show?.[b.dataset.key];
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    const coach = computed.coach || lab.coach(state, computed) || { title: '', body: '' };
    $('insight-title').innerHTML = mathText(coach.title || '');
    $('insight-body').innerHTML = prose(coach.body || '');

    setLaw(lab.law(state, computed));
    $('eq-live').innerHTML = lab.liveRows(state, computed);
    const readout = lab.readout(state, computed);
    $('readout').innerHTML = readout;
    renderResult(readout);

    const plot = lab.plot(state, computed);
    const canvas = $('mini-plot');
    if (!plot) {
      canvas.hidden = true;
    } else {
      canvas.hidden = false;
      // A lab whose graph is the point (RC) puts it right under the headline numbers, taller. On a
      // phone, where Setup and Equations share one sheet, it goes into the lab's own slot in Setup,
      // beside the controls that drive it.
      const slot = plot.lead && PHONE.matches ? document.querySelector('.controls .plot-slot') : null;
      if (slot) {
        if (canvas.parentElement !== slot) slot.append(canvas);
      } else {
        const anchor = plot.lead ? $('eq-result') : $('insight');
        if (canvas.previousElementSibling !== anchor) anchor.after(canvas);
      }
      canvas.classList.toggle('lead', !!plot.lead);
      drawPlot(canvas, plot);
    }
  }

  // A plot drawn while its panel is hidden (the phone's Equations sheet) has no size to draw at:
  // draw it again whenever the canvas takes a new size.
  let lastPlot = null;
  let plotObserver = null;
  function drawPlot(canvas, plot) {
    lastPlot = plot;
    if (!plotObserver && typeof ResizeObserver !== 'undefined') {
      plotObserver = new ResizeObserver(() => lastPlot && !canvas.hidden && drawPlot(canvas, lastPlot));
      plotObserver.observe(canvas);
    }
    catalog.plots?.[plot.type]?.(canvas, plot);
  }

  /** Problem blind mode: scenario names lose the half that states the answer. */
  function setBlind(on) {
    if (on === blind) return;
    blind = on;
    const sel = $('scenario');
    const keep = sel.value;
    for (const o of sel.options) {
      const sc = scenarioList.find((x) => x.id === o.value);
      if (sc) o.textContent = on ? neutralName(sc.name) : sc.name;
    }
    sel.value = keep;
  }

  return { mount, update, setBlind };
}
