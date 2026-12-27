import '@flux/shells/engineering/styles/main.css';
import '@flux/shells/engineering/styles/practice.css';
import '@flux/shells/engineering/styles/stage.css';
import '@flux/shells/styles/notes.css';
import '@flux/shells/styles/scene.css';
import { openNotesFromRoute } from '@flux/shells/notes.js';
import 'katex/dist/katex.min.css';
import './styles.css';
import { mountTrackBar } from '@flux/core';
import { createScene } from '@flux/core/scene3d/createScene.js';
import { ANSWER_LAYER } from '@flux/core/scene3d/manim.js';
import { createStage } from '@flux/shells/engineering/stage.js';
import { createSceneHost } from '@flux/shells/scene/host.js';
import { openAt } from '@flux/shells/scene/run.js';
import { examById, examForLab } from './data/catalog.js';
import { neighborExam, parseHash, problemQuery, writeHash } from './engine/router.js';
import { loadExamLabs, loadLab } from './labs/load.js';
import { course } from './manifest.js';
import { applyExample } from './notes/setups.js';
import { applyProblem } from './problems/simbridge.js';
import { createHUD } from './ui/hud.js';
import { createPractice } from './ui/problems.js';

mountTrackBar(document.getElementById('brand'));

/**
 * A scene lab (src/scene/) draws on the three.js canvas. A flat lab hides that canvas and draws on the
 * stage's own (src/labs/diagram.js).
 */
const canvas = document.getElementById('c');
const { renderer, scene, camera, controls, labels, grid } = createScene(canvas);
grid.group.visible = false;
camera.layers.enable(ANSWER_LAYER);
const ctx = { scene, camera, controls, grid, renderer };
const stage = createStage(canvas);

const app = {
  examId: 'u1',
  labId: 'bond',
  lab: null,
  handles: {},
  slices: {},
  gen: 0,
  dirty: true,
  query: '',
};

const computed = {};
let practice = null;
let loadingProblem = false;

function slice() {
  return app.slices[app.labId] || {};
}

function bump(physics = true) {
  app.dirty = true;
  if (physics && !loadingProblem) practice?.noteEdit();
}

function publicState() {
  const s = slice();
  s.lab = app.labId;
  s.examId = app.examId;
  return s;
}

let practiceBlind = false;
let workFirst = false;
const blind = () => practiceBlind || workFirst;
const host = createSceneHost({
  canvas,
  camera,
  controls,
  viewBar: document.getElementById('views'),
  current: () => ({ lab: app.lab, handle: app.handles[app.labId], s: slice() }),
  blind,
  touched: () => practice?.noteEdit(),
  setScenario: (id) => setScenario(id),
});
const { rig, grab, still } = host;

const workBtn = document.getElementById('btn-work-first');
function applyBlind() {
  if (blind()) camera.layers.disable(ANSWER_LAYER);
  else camera.layers.enable(ANSWER_LAYER);
  document.body.classList.toggle('work-first', workFirst);
  workBtn.setAttribute('aria-pressed', String(workFirst));
  workBtn.textContent = workFirst ? 'Reveal answers' : 'Work it first';
  app.dirty = true;
}
function toggleWorkFirst() {
  if (!app.lab) return;
  workFirst = !workFirst;
  applyBlind();
}
workBtn.addEventListener('click', toggleWorkFirst);

/** The clock of a scene lab. A flat lab may keep a quantity of its own under the same name. */
const clockOf = (s, lab = app.lab) => (lab?.scene ? s.run : null);

/** Pause or play. At the end of a scene's run, Play starts it again. A flat lab's play wraps by itself. */
function toggleRun() {
  const s = slice();
  if (!clockOf(s)) {
    if (s.anim) s.anim.playing = !s.anim.playing;
    app.dirty = true;
    return;
  }
  s.run.playing = !s.run.playing;
  if (s.run.playing) app.lab.replay?.(s);
  s.run.stopAt = null;
  app.dirty = true;
}
/** A worked example or a prediction runs up to its state and stops there. */
function showState() {
  const s = slice();
  if (!clockOf(s)) return;
  app.lab.pace?.(s);
  openAt(s, { still: still.matches });
  app.lab.seek?.(s);
}

const sheetBtn = document.getElementById('btn-sheet');
sheetBtn?.addEventListener('click', () => {
  const on = document.body.classList.toggle('sheet-explain');
  sheetBtn.setAttribute('aria-pressed', String(on));
  sheetBtn.textContent = on ? 'Setup' : 'Explain';
  app.dirty = true;
});

function setScenario(id) {
  const lab = app.lab;
  if (!lab) return;
  practice?.noteEdit();
  lab.applyScenario?.(id, slice());
  if (lab.scene) host.start(lab, slice());
  if (lab.scene && !rig.view) rig.go();
  bump();
}

function setLabIndex(i) {
  const id = examById(app.examId).labs[i];
  if (id) setLab(id);
}

function shiftExam(dir) {
  const next = neighborExam(app.examId, dir);
  if (next.id !== app.examId) setExam(next.id);
}

async function setExam(examId, preferredLab) {
  const exam = examById(examId);
  app.examId = exam.id;
  await loadExamLabs(exam.labs);
  const id = preferredLab && exam.labs.includes(preferredLab) ? preferredLab : exam.labs[0];
  if (id) return setLab(id);
  leaveLab();
  app.lab = null;
  app.labId = null;
  host.enter(null);
  hud.mount(null, exam, { examId: exam.id });
  practice?.onMount({ byProblem: loadingProblem });
  writeHash(exam.id, '', { replace: booting, query: app.query });
  app.dirty = true;
}

function leaveLab() {
  if (app.lab?.scene) app.lab.exit(ctx, app.handles[app.labId], slice());
}

async function setLab(labId) {
  if (!labId) return;
  if (app.labId === labId && app.lab) return;
  const my = ++app.gen;
  const exam = examForLab(labId);
  await loadExamLabs(exam.labs);
  const lab = await loadLab(labId);
  if (!lab || my !== app.gen) return;
  leaveLab();
  // Work it first belongs to the lab it was pressed in.
  workFirst = false;
  applyBlind();
  app.examId = lab.exam || exam.id;
  app.labId = labId;
  app.lab = lab;
  if (!app.slices[labId]) {
    const s = lab.defaultState();
    const list = typeof lab.scenarios === 'function' ? lab.scenarios() : lab.scenarios || [];
    if (list[0]) lab.applyScenario?.(list[0].id, s);
    if (lab.scene) host.start(lab, s);
    app.slices[labId] = s;
  }
  slice().lab = labId;
  grab.drop();
  host.enter(lab);
  // The scene and its vessel come first on the page, so there the predictions start folded.
  document.getElementById('predict-fold').open = !lab.scene;
  canvas.hidden = !lab.scene;
  stage.plot.hidden = !!lab.scene;
  if (lab.scene) {
    app.handles[labId] ||= lab.init(ctx);
    lab.enter(ctx, app.handles[labId], slice());
  }
  hud.mount(lab, examById(app.examId), slice());
  if (lab.scene) {
    host.fillChips(lab);
    host.syncViews(lab, slice());
  }
  practice?.onMount({ byProblem: loadingProblem });
  writeHash(app.examId, labId, { replace: booting, query: app.query });
  app.dirty = true;
}

let booting = true;

async function openProblemInApp(inst, { push = true, query = true } = {}) {
  const tpl = inst.tpl;
  app.query = query ? problemQuery(tpl.id, inst.seed) : '';
  loadingProblem = true;
  try {
    if (tpl.lab) {
      await setLab(tpl.lab);
      if (app.lab?.id !== tpl.lab) await setLab(tpl.lab);
    } else if (app.examId !== tpl.exam) await setExam(tpl.exam);
    let note = '';
    if (tpl.lab && app.lab?.id === tpl.lab) {
      note = applyProblem(app.lab, slice(), inst);
      if (clockOf(slice())) {
        app.lab.pace?.(slice());
        Object.assign(slice().run, { playing: false, touched: true });
      }
      bump();
    }
    writeHash(app.examId, app.labId, { replace: !push, query: app.query });
    return note;
  } finally {
    loadingProblem = false;
  }
}

const hud = createHUD({
  setLab,
  setExam,
  setScenario,
  setLabIndex,
  shiftExam,
  resetCamera: () => app.lab?.scene && rig.go(),
  toggleShow(key) {
    const s = slice();
    s.show = { ...(s.show || {}), [key]: clockOf(s) ? s.show?.[key] === false : !s.show?.[key] };
    bump(false);
  },
  toggleSweep: toggleRun,
  handleKey(e) {
    if (!app.lab) return;
    if (e.key === 'w' || e.key === 'W') toggleWorkFirst();
    if (e.key === ' ' && (clockOf(slice()) || slice().anim) && !/BUTTON|INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) {
      e.preventDefault();
      toggleRun();
    }
  },
  togglePractice: () => practice.toggle(),
  escape: () => practice.escape(),
  bump,
  slice,
  addCharge: () => {},
  deleteSelected: () => {},
  setChargeQ: () => {},
  setCoord: () => bump(),
  fitView() {
    showState();
    bump(false);
  },
  selectCharge: () => {},
  examId: () => app.examId,
  explore: (labId) => setLab(labId),
  showLab: (labId) => setLab(labId),
  practiceChapter(examId) {
    const go = examId && examId !== app.examId ? setExam(examId) : Promise.resolve();
    return go.then(() => practice?.open());
  },
  setupExample(examId, ex) {
    const go = examId && examId !== app.examId ? setExam(examId, ex.lab) : setLab(ex.lab);
    return go.then(() => {
      if (!app.lab || app.lab.id !== ex.lab) return;
      applyExample(app.lab, slice(), ex);
      showState();
      if (clockOf(slice())) slice().run.touched = true;
      if (app.lab.scene && !rig.view) rig.go();
      bump(false);
    });
  },
  reframe: () => {
    app.dirty = true;
  },
});

practice = createPractice({
  openInLab: openProblemInApp,
  clearQuery({ push = false } = {}) {
    if (!app.query) return;
    app.query = '';
    writeHash(app.examId, app.labId, { replace: !push });
  },
  setSceneBlind(on) {
    practiceBlind = on;
    applyBlind();
  },
  labId: () => app.labId,
  examId: () => app.examId,
  setExam: (id) => setExam(id),
  slice,
  computed,
  labelLayer: labels.domElement,
  // A problem's notes link opens its section beside the problem.
  openNotes: (where) => hud.notes?.open(where),
});

function followUrl() {
  const route = parseHash();
  const { examId, labId, problemId, seed } = route;
  if (practice.followUrl(problemId, seed)) return;
  openNotesFromRoute(hud.notes, route);
  if (examId === app.examId && labId === app.labId) return;
  if (labId) setLab(labId);
  else setExam(examId);
}
window.addEventListener('hashchange', followUrl);
window.addEventListener('popstate', followUrl);

function recompute() {
  const lab = app.lab;
  if (!lab) return;
  ctx.handle = app.handles[app.labId];
  for (const key of Object.keys(computed)) delete computed[key];
  lab.recompute(slice(), computed, ctx);
  computed.coach = lab.coach(slice(), computed);
}

/** Panels move (the sheet, practice, a resize), and the diagram must refit the space they leave. */
let layoutKey = '';
let layoutChecked = 0;
function layoutChanged(now) {
  if (now - layoutChecked < 200) return false;
  layoutChecked = now;
  const parts = [window.innerWidth, window.innerHeight, document.body.className];
  for (const id of ['brand', 'eq-panel', 'controls', 'readout', 'problems', 'btn-sheet', 'notes']) {
    const el = document.getElementById(id);
    const r = el && !el.hidden ? el.getBoundingClientRect() : null;
    parts.push(r ? `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}` : '-');
  }
  const key = parts.join('|');
  if (key === layoutKey) return false;
  layoutKey = key;
  return true;
}

function draw() {
  if (app.lab) stage.show(app.lab, slice(), undefined, { blind: blind() });
}

/** One frame of a scene lab. The panels typeset maths, so they follow the motion a dozen times a second. */
let hudWait = 0;
function sceneFrame(lab, s, dt) {
  ctx.dt = dt;
  host.syncViews(lab, s);
  if (grab.held) app.dirty = true;
  // The panel follows a few times a second, and once more when the run stops, so it ends on the last value.
  if (!blind() && lab.tick(dt, s, computed, ctx) && ((hudWait -= dt) <= 0 || !s.run.playing)) app.dirty = true;
  rig.step(dt);
  host.place();
  recompute();
  // A problem not solved yet shows the start, never the state it asks about.
  ctx.blind = blind();
  ctx.t = ctx.blind ? s.t0 || 0 : s.t;
  ctx.free = rig.free;
  camera.updateMatrixWorld();
  const avoid = lab.syncViews(s, computed, ctx) || [];
  ctx.handle.stage.settleTags(camera, rig.free, avoid);
  if (app.dirty || s.dirty) {
    hudWait = 0.08;
    hud.update(publicState(), computed, lab);
    host.syncChips(s);
    practice.afterUpdate();
    app.dirty = false;
    s.dirty = false;
  }
  practice.frame();
  renderer.render(scene, camera);
  labels.render(scene, camera);
}

let lastFrame = 0;
function frame(now = 0) {
  const dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0;
  lastFrame = now;
  if (app.lab?.scene) {
    sceneFrame(app.lab, slice(), dt);
    requestAnimationFrame(frame);
    return;
  }
  if (typeof app.lab?.tick === 'function' && slice().anim && dt > 0 && app.lab.tick(dt, slice(), computed)) app.dirty = true;
  const relayout = layoutChanged(now);
  if (app.dirty) {
    recompute();
    hud.update(publicState(), computed, app.lab);
    practice.afterUpdate();
  }
  if (app.dirty || relayout) draw();
  app.dirty = false;
  practice.frame();
  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => {
  app.dirty = true;
});

window.__flux = window.__gauss = {
  camera,
  get state() {
    return publicState();
  },
  computed,
  app,
  practice,
  stage,
  rig,
  courseId: course.id,
};

const boot = parseHash();
setExam(boot.examId, boot.labId).then(() => {
  booting = false;
  if (boot.problemId) practice.followUrl(boot.problemId, boot.seed);
  else openNotesFromRoute(hud.notes, boot);
  recompute();
  hud.update(publicState(), computed, app.lab);
  frame();
});
