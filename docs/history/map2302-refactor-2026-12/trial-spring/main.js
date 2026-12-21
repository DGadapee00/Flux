/**
 * Trial lab: a mass on a spring whose solution is the scene.
 * World axes: time runs along +X, position x along +Y, velocity along +Z. "Now" is always X = 0,
 * so the past streams away to the left and the future waits on the right.
 */
import '@flux/shells/physics/styles/main.css';
import 'katex/dist/katex.min.css';
import './style.css';
import katex from 'katex';
import * as THREE from 'three';
import { CSS2DObject, createScene } from '@flux/core/scene3d/createScene.js';
import { Arrow, M, fatLine, fatSegments, updateFatLine } from '@flux/core/scene3d/manim.js';
import { accel, alpha, critical, exact, omega0, regime, step, zeta } from './physics.js';

const $ = (id) => document.getElementById(id);
const canvas = $('c');
const { renderer, scene, camera, controls, labels, grid } = createScene(canvas);
grid.visible = false; // this lab's planes carry three different units, so it draws its own
Object.assign(controls, { enablePan: false, minDistance: 6, maxDistance: 900 });
camera.near = 0.5;
camera.far = 1200;

/** Scene units per second, per metre and per m/s. With k/m = 16 the undamped loop is a circle. */
const U = { t: 2, x: 10, v: 2.5 };
const PAST = 4.5;
const FUTURE = 3;
const PULL = 0.25; // where each damping case starts, m
const MAX_X = 0.32;
const p = { m: 1, c: 0.5, k: 16 };
const s = { x: PULL, v: 0, t: 0, held: false, target: PULL, playing: true, rate: 1, auto: 0 };

// ------------------------------------------------------------------------------- scene parts
const tag = (text, cls, color) => {
  const el = document.createElement('div');
  el.className = `tag ${cls}`;
  el.textContent = text;
  if (color) el.style.color = color;
  const o = new CSS2DObject(el);
  scene.add(o);
  return o;
};
const put = (o, x, y, z) => (o.position.set(x, y, z), o);
const show = (o, on) => { o.element.style.opacity = on ? 1 : 0; };

/** A ruled plane in PHY 2049's grid colours. `at(a, b)` maps its two axes into the scene. */
function plane([a0, a1], [b0, b1], at) {
  const minor = [];
  const major = [];
  for (let a = a0; a <= a1; a += 0.5) (Number.isInteger(a) ? major : minor).push(...at(a, b0), ...at(a, b1));
  for (let b = b0; b <= b1; b += 0.5) (Number.isInteger(b) ? major : minor).push(...at(a0, b), ...at(a1, b));
  const parts = [[fatSegments(minor, { color: M.blueE, width: 1, opacity: 0.22 }), 0.22], [fatSegments(major, { color: M.blueD, width: 1.3, opacity: 0.36 }), 0.36]];
  for (const [o] of parts) scene.add(o);
  return (f) => { for (const [o, base] of parts) { o.material.opacity = base * f; o.visible = f > 0.01; } };
}
const T0 = -PAST * U.t;
const T1 = FUTURE * U.t;
const floor = plane([T0, T1], [-4, 4], (a, b) => [a, 0, b]);
const wall = plane([T0, T1], [-4, 4], (a, b) => [a, b, 0]);
const face = plane([-4, 4], [-4, 4], (a, b) => [0, b, a]);

const axes = [[T0, 0, 0, T1, 0, 0], [0, -4, 0, 0, 4, 0], [0, 0, -4, 0, 0, 4]].map((q) => {
  const o = fatSegments(q, { color: M.white, width: 1.8, opacity: 0.6 });
  scene.add(o);
  return o;
});
const names = { t: put(tag('t', 'name'), T1 + 0.45, 0, 0), x: put(tag('x', 'name', 'var(--blue)'), 0, 3.4, 0), v: put(tag('v', 'name', 'var(--green)'), 0, 0, 4.5) };
const ticks = { t: [], x: [], v: [] };
for (const t of [-4, -3, -2, -1, 1, 2]) ticks.t.push(put(tag(`${t > 0 ? '+' : '−'}${Math.abs(t)} s`, Math.abs(t) % 2 ? 'tick extra' : 'tick'), t * U.t, -0.3, 0));
for (const x of [-20, -10, 10, 20]) ticks.x.push(put(tag(`${x < 0 ? '−' : ''}${Math.abs(x)} cm`, Math.abs(x) === 10 ? 'tick extra' : 'tick'), 0, x / 10, 0));
for (const v of [-0.8, 0.8]) ticks.v.push(put(tag(`${v < 0 ? '−' : ''}${Math.abs(v)} m/s`, 'tick extra'), 0, -0.3, v * U.v));

// The curve: bright where it has happened, faint where it has not. The fade is fixed to age.
const bg = new THREE.Color(M.bg);
const ink = new THREE.Color(M.yellow);
function strand(n, bright, width) {
  const colors = [];
  for (let i = 0; i < n; i++) {
    const c = bg.clone().lerp(ink, bright(i / (n - 1)));
    colors.push(c.r, c.g, c.b);
  }
  const line = fatLine(new Array(n * 3).fill(0), { colors, width });
  scene.add(line);
  return { line, n, flat: new Float32Array(n * 3) };
}
const past = strand(520, (f) => 1 - 0.86 * f ** 1.4, 3.6);
const future = strand(360, (f) => 0.42 * (1 - f) ** 0.8, 2.2);

// The body: a turned steel weight on a wound spring, hung from a short beam.
const steel = new THREE.MeshStandardMaterial({ color: 0xc9c3bd, roughness: 0.42, metalness: 0.35, emissive: 0x000000 });
const weight = new THREE.Group();
const R = 0.62;
const H = 0.4;
weight.add(new THREE.Mesh(new THREE.LatheGeometry([[0, -H], [R - 0.08, -H], [R, -H + 0.08], [R, H - 0.08], [R - 0.08, H], [0.16, H], [0.12, H + 0.12], [0, H + 0.12]].map((q) => new THREE.Vector2(...q)), 64), steel));
const eye = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 12, 32), steel);
eye.position.y = H + 0.22;
weight.add(eye);
const grip = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), new THREE.MeshBasicMaterial({ visible: false }));
weight.add(grip);
scene.add(weight);
const TOP = 5.9;
const beam = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.1), new THREE.MeshStandardMaterial({ color: 0x4b4a4c, roughness: 0.8 }));
beam.position.y = TOP + 0.07;
scene.add(beam);
const COILS = 11;
const coilN = 420;
const coil = fatLine(new Array(coilN * 3).fill(0), { color: 0xd8d2cc, width: 2.6 });
scene.add(coil);
const coilFlat = new Float32Array(coilN * 3);
function drawCoil(y) {
  const y0 = y + H + 0.34;
  const lead = 0.22;
  for (let i = 0; i < coilN; i++) {
    const f = i / (coilN - 1);
    const g = Math.min(1, Math.max(0, (f - 0.04) / 0.92));
    const r = 0.34 * Math.min(1, g / 0.05, (1 - g) / 0.05);
    const th = g * COILS * 2 * Math.PI;
    coilFlat[i * 3] = r * Math.cos(th);
    coilFlat[i * 3 + 1] = f < 0.04 ? y0 + (f / 0.04) * lead : f > 0.96 ? TOP - ((1 - f) / 0.04) * lead : y0 + lead + g * (TOP - y0 - 2 * lead);
    coilFlat[i * 3 + 2] = r * Math.sin(th);
  }
  updateFatLine(coil, coilFlat);
}

const state = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshBasicMaterial({ color: M.yellow }));
scene.add(state);
const reach = fatLine([0, 0, 0, 0, 0, 1], { color: M.green, width: 2 });
scene.add(reach);
const vTag = tag('', '', 'var(--green)');
const arrows = { k: new Arrow(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, M.blue, undefined, undefined, 0.045), c: new Arrow(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, M.green, undefined, undefined, 0.045) };
const arrowTags = { k: tag('', '', 'var(--blue)'), c: tag('', '', 'var(--green)') };
scene.add(arrows.k, arrows.c);
const hint = tag('Drag the mass', 'hint');

// ------------------------------------------------------------------------------- the motion
const H_STEP = 1 / 480;
const KEEP = Math.ceil(PAST * 120) + 4;
const log = { t: new Float64Array(KEEP), x: new Float64Array(KEEP), v: new Float64Array(KEEP), n: 0 };
const note = () => { const i = log.n++ % KEEP; log.t[i] = s.t; log.x[i] = s.x; log.v[i] = s.v; };
s.t = -PAST - 0.02;
while (s.t < 0) { s.t += 1 / 120; note(); }

/** Keep a throw, or a softer spring, from carrying the mass into the beam. */
function limit() {
  const a = Math.hypot(s.x, s.v / omega0(p));
  if (a > 0.38) { s.v *= 0.38 / a; s.x *= 0.38 / a; }
}
let owed = 0;
let count = 0;
function advance(dt) {
  owed += dt * s.rate;
  while (owed >= H_STEP) {
    owed -= H_STEP;
    if (s.held || s.auto > 0) {
      // The hand: a stiff follower, so a throw leaves with the speed the hand had.
      const w = s.held ? 24 : 11;
      const a = w * w * (s.target - s.x) - 2 * w * s.v;
      s.v += a * H_STEP;
      s.x += s.v * H_STEP;
      if (s.auto > 0 && (s.auto -= H_STEP) <= 0) { s.auto = 0; s.x = PULL; s.v = 0; }
    } else [s.x, s.v] = step(p, s.x, s.v, H_STEP);
    s.t += H_STEP;
    if (++count % 4 === 0) note();
  }
}

function drawStrands() {
  let i = log.n - 1;
  let hi = { t: s.t, x: s.x, v: s.v };
  const at = (j) => ({ t: log.t[j % KEEP], x: log.x[j % KEEP], v: log.v[j % KEEP] });
  let lo = at(i);
  for (let n = 0; n < past.n; n++) {
    const t = s.t - (n / (past.n - 1)) * PAST;
    while (lo.t > t && i > log.n - KEEP + 1) { hi = lo; lo = at(--i); }
    const f = hi.t > lo.t ? Math.max(0, (t - lo.t) / (hi.t - lo.t)) : 0;
    past.flat[n * 3] = (t - s.t) * U.t;
    past.flat[n * 3 + 1] = (lo.x + f * (hi.x - lo.x)) * U.x;
    past.flat[n * 3 + 2] = (lo.v + f * (hi.v - lo.v)) * U.v;
  }
  updateFatLine(past.line, past.flat);
  // While the mass is held, this is what would happen if it were let go now.
  const v0 = s.auto ? 0 : s.v;
  for (let n = 0; n < future.n; n++) {
    const t = (n / (future.n - 1)) * FUTURE;
    const [x, v] = exact(p, s.x, v0, t);
    future.flat.set([t * U.t, x * U.x, v * U.v], n * 3);
  }
  updateFatLine(future.line, future.flat);
}

// ------------------------------------------------------------------------------- camera
const VIEWS = {
  space: { dir: new THREE.Vector3(0.66, 0.4, 0.7), at: new THREE.Vector3(-1.5, 0.9, 0), w: 6.5, h: 5.4, fov: 34 },
  graph: { dir: new THREE.Vector3(0, 0, 1), at: new THREE.Vector3((T0 + T1) / 2, 0.95, 0), w: 8.1, h: 5.4, fov: 4 },
  phase: { dir: new THREE.Vector3(-1, 0, 0), at: new THREE.Vector3(0, 0.95, 0), w: 4.9, h: 5.4, fov: 4 },
};
for (const v of Object.values(VIEWS)) v.dir.normalize();
let view = 'space';
let tween = null;
const free = { w: 1, h: 1, dx: 0, dy: 0 };
function measure() {
  const W = innerWidth;
  const Hh = innerHeight;
  if (W <= 860) {
    const h = $('sheet').getBoundingClientRect().top;
    Object.assign(free, { w: W, h: h - 62, dx: 0, dy: Hh / 2 - (h + 62) / 2 });
  } else {
    const l = $('law').getBoundingClientRect().right;
    const r = $('setup').getBoundingClientRect().left;
    Object.assign(free, { w: r - l - 16, h: Hh - 76, dx: (l + r) / 2 - W / 2, dy: -28 });
  }
  camera.setViewOffset(W, Hh, -free.dx, free.dy, W, Hh);
}
/** How far back the camera must be for a view's half-width and half-height to fit the free space. */
function distance(v, fov) {
  const tan = Math.tan((fov * Math.PI) / 360);
  return Math.max(v.h / (tan * (free.h / innerHeight)), v.w / ((tan * free.w) / innerHeight));
}
function place(dir, at, d, fov) {
  camera.fov = fov;
  camera.position.copy(at).addScaledVector(dir, d);
  controls.target.copy(at);
  camera.lookAt(at);
  camera.updateProjectionMatrix();
}
function pressed(name) {
  for (const b of document.querySelectorAll('#views button')) b.setAttribute('aria-pressed', b.dataset.view === name);
}
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function go(name, instant = still) {
  view = name;
  pressed(name);
  const v = VIEWS[name];
  if (instant) { tween = null; return place(v.dir, v.at, distance(v, v.fov), v.fov); }
  const off = camera.position.clone().sub(controls.target);
  // Frame size, not distance, is what eases: the lens flattens without the picture jumping.
  tween = { f: 0, v, dir: off.clone().normalize(), at: controls.target.clone(), size: off.length() * Math.tan((camera.fov * Math.PI) / 360), fov: camera.fov };
}
const qa = new THREE.Quaternion();
const q0 = new THREE.Quaternion();
function moveCamera(dt) {
  if (tween) {
    tween.f = Math.min(1, tween.f + dt / 1.15);
    const f = tween.f;
    const e = f * f * f * (f * (6 * f - 15) + 10);
    const { v } = tween;
    qa.setFromUnitVectors(tween.dir, v.dir);
    const dir = tween.dir.clone().applyQuaternion(q0.identity().slerp(qa, e));
    const fov = tween.fov * (v.fov / tween.fov) ** e;
    const size = THREE.MathUtils.lerp(tween.size, distance(v, v.fov) * Math.tan((v.fov * Math.PI) / 360), e);
    place(dir, tween.at.clone().lerp(v.at, e), size / Math.tan((fov * Math.PI) / 360), fov);
    if (f === 1) tween = null;
    return;
  }
  if (!view && camera.fov < 33.9) {
    // Turned by hand out of a flat view: bring the depth back, at the same size on screen.
    const fov = camera.fov + (34 - camera.fov) * Math.min(1, dt * 5);
    const off = camera.position.clone().sub(controls.target);
    off.multiplyScalar(Math.tan((camera.fov * Math.PI) / 360) / Math.tan((fov * Math.PI) / 360));
    camera.position.copy(controls.target).add(off);
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  controls.update();
}
let turnFrom = null;
controls.addEventListener('start', () => { tween = null; turnFrom = camera.position.clone().sub(controls.target).normalize(); });
controls.addEventListener('change', () => {
  if (!view || !turnFrom || tween) return;
  if (camera.position.clone().sub(controls.target).normalize().angleTo(turnFrom) > 0.03) { view = ''; pressed(''); }
});

// ------------------------------------------------------------------------------- the hand
const ray = new THREE.Raycaster();
const hit = new THREE.Vector3();
const sheet = new THREE.Plane();
function aim(e) {
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
}
const over = (e) => (aim(e), ray.intersectObject(grip).length > 0);
/** Height of the pointer on the upright plane through the mass that faces the camera. */
function height(e) {
  aim(e);
  const n = camera.position.clone().sub(controls.target).setY(0).normalize();
  sheet.setFromNormalAndCoplanarPoint(n, weight.position);
  return ray.ray.intersectPlane(sheet, hit) ? hit.y : null;
}
let grab = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.button || !over(e)) return;
  e.stopImmediatePropagation();
  canvas.setPointerCapture(e.pointerId);
  grab = { id: e.pointerId, dy: height(e) - weight.position.y };
  Object.assign(s, { held: true, auto: 0, target: s.x });
  hint.visible = false;
  setPlaying(true);
  canvas.style.cursor = 'grabbing';
}, true);
canvas.addEventListener('pointermove', (e) => {
  if (!grab) { if (e.pointerType === 'mouse' && !e.buttons) { const on = over(e); canvas.style.cursor = on ? 'grab' : ''; steel.emissive.setHex(on ? 0x2a2926 : 0); } return; }
  if (e.pointerId !== grab.id) return;
  const y = height(e);
  if (y != null) s.target = THREE.MathUtils.clamp((y - grab.dy) / U.x, -MAX_X, MAX_X);
});
const letGo = (e) => {
  if (!grab || e.pointerId !== grab.id) return;
  grab = null;
  s.held = false;
  limit();
  canvas.style.cursor = '';
};
canvas.addEventListener('pointerup', letGo);
canvas.addEventListener('pointercancel', letGo);

// ------------------------------------------------------------------------------- panels
const tex = (el, t) => katex.render(t, el, { throwOnError: false, trust: true, displayMode: false });
const BLUE = '#58c4dd';
const GREEN = '#83c167';
tex($('eq'), String.raw`m x''+\textcolor{${GREEN}}{c x'}+\textcolor{${BLUE}}{k x}=0`);
const sg = (v, d = 2) => { const t = v.toFixed(d); return Number(t) === 0 ? (0).toFixed(d) : t.replace('-', '−'); };
$('live').innerHTML = [['x', 'position x', BLUE], ['v', 'velocity x′', GREEN], ['ma', 'm x″', ''], ['cv', '+ c x′', GREEN], ['kx', '+ k x', BLUE]]
  .map(([id, name, color]) => `<dt${id === 'ma' ? ' class="sum"' : ''}>${name}</dt><dd id="r-${id}"${id === 'ma' ? ' class="sum"' : ''} style="color:${color}"></dd>`).join('') + '<dt class="sum">sum</dt><dd class="sum" id="r-sum"></dd>';

const COACH = {
  none: ['Nothing is lost', 'Every swing is the same height. Seen along the time axis, the curve closes on itself and goes round for ever.'],
  under: ['Each swing shrinks by the same ratio', 'Damping always pushes against the velocity. Look along the time axis: the shrinking swings are a spiral into rest.'],
  critical: ['Back to rest without a swing', 'At this damping the two roots meet. Let go from rest and the mass returns without crossing the middle. Throw it hard enough and it crosses once.'],
  over: ['More damping, slower return', 'Both roots are real. The slow one sets how long the mass takes to creep back.'],
};
function solution(r) {
  const a = alpha(p);
  const w = omega0(p);
  const f = (v) => String(Number(v.toPrecision(3)));
  if (r === 'none') return String.raw`x=A\cos(${f(w)}\,t-\varphi)`;
  if (r === 'under') return String.raw`x=A e^{-${f(a)}\,t}\cos(${f(Math.sqrt(w * w - a * a))}\,t-\varphi)`;
  if (r === 'critical') return String.raw`x=(C_1+C_2t)\,e^{-${f(a)}\,t}`;
  const q = Math.sqrt(a * a - w * w);
  return String.raw`x=C_1e^{-${f(a - q)}\,t}+C_2e^{-${f(a + q)}\,t}`;
}
function setup() {
  const r = regime(p);
  $('c-out').textContent = `${p.c.toFixed(1)} N s/m`;
  $('k-out').textContent = `${p.k.toFixed(1)} N/m`;
  $('m-out').textContent = `${p.m.toFixed(2)} kg`;
  for (const id of ['c', 'k', 'm']) $(`s-${id}`).value = p[id];
  for (const b of document.querySelectorAll('#presets button')) b.setAttribute('aria-pressed', b.dataset.case === r);
  [$('coach-title').textContent, $('coach').textContent] = COACH[r];
  tex($('sol'), solution(r));
}
for (const id of ['c', 'k', 'm']) $(`s-${id}`).addEventListener('input', (e) => { p[id] = Number(e.target.value); if (!s.held) limit(); setup(); });
const RATIO = { none: 0, under: 0.0625, critical: 1, over: 2 };
$('presets').addEventListener('click', (e) => {
  const id = e.target.dataset.case;
  if (!id) return;
  p.c = RATIO[id] * critical(p);
  Object.assign(s, { auto: 0.75, target: PULL });
  setPlaying(true);
  setup();
});
function setPlaying(on) { s.playing = on; $('play').textContent = on ? 'Pause' : 'Play'; }
$('play').addEventListener('click', () => setPlaying(!s.playing));
$('slow').addEventListener('click', (e) => { s.rate = s.rate === 1 ? 0.25 : 1; e.target.setAttribute('aria-pressed', s.rate !== 1); });
let forces = true;
$('forces').addEventListener('click', (e) => { forces = !forces; e.target.setAttribute('aria-pressed', forces); });
$('views').addEventListener('click', (e) => e.target.dataset.view && go(e.target.dataset.view));
addEventListener('keydown', (e) => { if (e.code === 'Space' && !/BUTTON|INPUT/.test(e.target.tagName)) { e.preventDefault(); setPlaying(!s.playing); } });

// ------------------------------------------------------------------------------- each frame
const smooth = THREE.MathUtils.smoothstep;
const right = new THREE.Vector3();
const looking = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);
const N_TO_UNITS = 0.42;
function drawForce(key, F, side, name) {
  const a = arrows[key];
  const L = Math.min(3.4, Math.abs(F) * N_TO_UNITS);
  const on = forces && L > 0.14;
  a.visible = on;
  show(arrowTags[key], on);
  if (!on) return;
  const y = s.x * U.x;
  a.position.copy(right).multiplyScalar(side * 0.95).setY(y);
  a.setDirection(F > 0 ? UP : DOWN);
  a.setLength(L);
  arrowTags[key].element.textContent = `${name} ${Math.abs(F).toFixed(1)} N`;
  arrowTags[key].position.copy(right).multiplyScalar(side * 1.8).setY(y + Math.sign(F) * L * 0.75);
}
function draw() {
  const y = s.x * U.x;
  const z = s.v * U.v;
  weight.position.y = y;
  drawCoil(y);
  state.position.set(0, y, z);
  updateFatLine(reach, [0, y, 0, 0, y, z]);
  drawStrands();

  // Each ruled plane shows as the view turns to face it.
  looking.copy(camera.position).sub(controls.target).normalize();
  const [fx, fy, fz] = [Math.abs(looking.x), Math.abs(looking.y), Math.abs(looking.z)];
  floor(smooth(fy, 0.02, 0.2));
  wall(smooth(fz, 0.93, 0.998));
  face(smooth(fx, 0.93, 0.998));
  const alongT = fx > 0.97;
  const alongV = fz > 0.985;
  for (const o of [...ticks.t, names.t]) show(o, !alongT);
  for (const o of [...ticks.v, names.v]) show(o, !alongV);
  const under = hint.visible && !alongT && !alongV;
  for (const o of ticks.x) show(o, Math.abs(o.position.y - y) > 0.62 && !(under && Math.abs(o.position.y - y + 1.05) < 0.45) && !(forces && Math.abs(s.v * p.c) > 0.3 && Math.abs(o.position.y - arrowTags.c.position.y) < 0.6));
  axes[0].visible = !alongT;
  axes[2].visible = !alongV;
  right.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
  for (const o of [...ticks.x, names.x]) o.position.set(-right.x * 0.85, o.position.y, -right.z * 0.85);

  drawForce('k', -p.k * s.x, 1, 'kx');
  drawForce('c', -p.c * s.v, -1, 'cx′');
  vTag.element.textContent = `${sg(s.v)} m/s`;
  vTag.position.set(0, y + (s.x < 0 ? -0.45 : 0.45), z); // clear of the spring force, which points the other way
  show(vTag, Math.abs(z) > 1.2 && !alongV);
  hint.position.set(0, y - 1.05, 0);
  show(hint, !alongT && !alongV);
  // Once the motion has died away, offer the mass again.
  if (!s.held && !s.auto && Math.hypot(s.x, s.v / omega0(p)) < 0.002) hint.visible = true;

  const a = s.held || s.auto ? 0 : accel(p, s.x, s.v);
  $('r-x').textContent = `${sg(s.x * 100, 1)} cm`;
  $('r-v').textContent = `${sg(s.v)} m/s`;
  const held = s.held || s.auto > 0;
  $('r-ma').textContent = held ? 'held' : `${sg(p.m * a)} N`;
  $('r-cv').textContent = held ? '–' : `${sg(p.c * s.v)} N`;
  $('r-kx').textContent = held ? '–' : `${sg(p.k * s.x)} N`;
  $('r-sum').textContent = held ? '–' : `${sg(p.m * a + p.c * s.v + p.k * s.x)} N`;
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (s.playing || s.held) advance(dt);
  moveCamera(dt);
  camera.updateMatrixWorld();
  draw();
  renderer.render(scene, camera);
  labels.render(scene, camera);
  requestAnimationFrame(frame);
}
addEventListener('resize', () => { measure(); if (view) go(view, true); });
setPlaying(!still);
setup();
measure();
go('space', true);
requestAnimationFrame(frame);
document.fonts?.ready.then(() => { measure(); if (view === 'space' && !tween) go('space', true); });
window.__trial = { s, p, camera, controls, go, weight, zeta };
