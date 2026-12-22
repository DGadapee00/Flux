/**
 * Trial lab: water's own surface is the scene. Volume runs along +X on a log scale, pressure along +Y
 * on a log scale, and temperature away from the viewer along −Z. From the front the surface is the P–v
 * diagram, from above the T–v diagram, and from the steam end the P–T diagram.
 */
import '@flux/shells/physics/styles/main.css';
import 'katex/dist/katex.min.css';
import './style.css';
import katex from 'katex';
import * as THREE from 'three';
import { createScene } from '@flux/core/scene3d/createScene.js';
import { M, fatLine, fatSegments, setFatSegments } from '@flux/core/scene3d/manim.js';
import { createRig } from '../../../map2302/src/scene/rig.js';
import { createStage } from '../../../map2302/src/scene/stage.js';
import { C0, P_CRIT, T_CRIT, V_CRIT, along, atTP, atTv, isobar, isochore, phase, psat, sat, tsat } from './physics.js';
import { createVessel } from './vessel.js';

const $ = (id) => document.getElementById(id);
const canvas = $('c');
const { renderer, scene, camera, controls, labels, grid } = createScene(canvas);
const stage = createStage({ scene });
grid.group.visible = false;
camera.layers.enableAll();
const { smoothstep } = THREE.MathUtils;

// ------------------------------------------------------------------------------- the chart
const V = [0.001, 400]; // m³/kg
const P = [0.001, 50]; // MPa
const T = [C0, C0 + 600]; // K
const lg = Math.log10;
const box = { x: [-4.6, 4.6], y: [-3, 3], z: [3.4, -3.4] };
const X = (v) => box.x[0] + ((lg(v) - lg(V[0])) / (lg(V[1]) - lg(V[0]))) * 9.2;
const Y = (p) => box.y[0] + ((lg(p) - lg(P[0])) / (lg(P[1]) - lg(P[0]))) * 6;
const Z = (t) => box.z[0] - ((t - T[0]) / 600) * 6.8;
const at = (r) => [X(r.v), Y(r.p), Z(r.T)];
const clampP = (r) => (r.p < P[0] ? null : r);

const BLUE = new THREE.Color(M.blue);
const GOLD = new THREE.Color(M.gold);
const MIX = new THREE.Color(0x8d8f93);
const blendInk = new THREE.Color();
/** Liquid is blue and vapour is gold. Past the critical point one turns into the other with density. */
function tint(x, v) {
  if (x !== null && x !== undefined) return blendInk.copy(x >= 1 ? GOLD : MIX);
  const f = smoothstep(lg(v), lg(V_CRIT) - 0.32, lg(V_CRIT) + 0.42);
  return blendInk.copy(BLUE).lerp(GOLD, f);
}

/** A sheet of rows of points, coloured point by point. */
function sheet(rows, ink) {
  const w = rows[0].length;
  const pos = [];
  const col = [];
  for (const row of rows) for (const r of row) {
    pos.push(...at(r));
    const c = ink(r);
    col.push(c.r, c.g, c.b);
  }
  const idx = [];
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < w; j++) {
    const a = i * w + j;
    idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.42, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, depthWrite: false }));
  stage.add(o);
  return o;
}
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const logs = (a, b, n) => steps(lg(a), lg(b), n).map((u) => 10 ** u);

const Tlow = tsat(P[0]);
// Close together near the critical point, where the dome turns over.
const cool = [...steps(Tlow, 620, 40), ...steps(620, T_CRIT - 0.4, 18).slice(1), T_CRIT];
const hot = [...steps(T_CRIT, 680, 12), ...steps(680, T[1], 18).slice(1)];
const cold = [...steps(T[0], Tlow, 3).slice(0, -1), ...cool];
/** Pressures from a to b, closest together near `crowd`, where an isotherm bends hardest. */
const bend = (a, b, n, crowd = a) => steps(0, 1, n).map((f) => 10 ** (crowd === a ? lg(a) + (lg(b) - lg(a)) * f ** 2.2 : lg(b) + (lg(a) - lg(b)) * (1 - f) ** 2.2));
const isotherm = (t) => [...bend(P[1], P_CRIT, 26, P_CRIT), ...bend(P_CRIT, P[0], 40).slice(1)].map((p) => atTP(t, p));
const sheets = [
  sheet(cold.map((t) => bend(P[1], Math.max(P[0], psat(t)), 26, Math.max(P[0], psat(t))).map((p, j) => (j === 26 && t > Tlow ? sat(t).f : atTP(t, p, 'f')))), () => BLUE),
  sheet(cool.map((t) => { const { f, g } = sat(t); return logs(f.v, g.v, 30).map((v) => ({ T: t, p: psat(t), v })); }), () => MIX),
  sheet(cool.map((t) => bend(psat(t), P[0], 40).map((p, j) => (j ? atTP(t, p, 'g') : sat(t).g))), () => GOLD),
  sheet(hot.map(isotherm), (r) => tint(null, r.v)),
];

// Ruled with the lines the flat diagrams are made of: temperatures every 50 °C, pressures every decade.
const ruled = [];
const heavy = [];
const run = (list, out) => { for (let i = 0; i + 1 < list.length; i++) if (list[i] && list[i + 1]) out.push(...at(list[i]), ...at(list[i + 1])); };
function lineAtT(t) {
  if (t >= T_CRIT) return isotherm(t);
  const ps = psat(t);
  if (ps < P[0]) return logs(P[1], P[0], 30).map((p) => atTP(t, p, 'f'));
  const { f, g } = sat(t);
  return [...logs(P[1], ps, 20).map((p) => atTP(t, p, 'f')), f, g, ...logs(ps, P[0], 50).map((p) => atTP(t, p, 'g'))];
}
for (let c = 0; c <= 600; c += 50) run(lineAtT(C0 + c), c % 100 ? ruled : heavy);
for (const p of [0.01, 0.1, 1, 10]) run(isobar(p, T[0], T[1], 60), heavy);
for (const p of [0.003, 0.03, 0.3, 3, 30]) run(isobar(p, T[0], T[1], 60), ruled);
const lines = [
  [stage.add(fatSegments(ruled, { color: M.white, width: 0.9, opacity: 0.14 })), 0.14],
  [stage.add(fatSegments(heavy, { color: M.white, width: 1.1, opacity: 0.27 })), 0.27],
];
const domeT = [...steps(Tlow, 620, 60), ...steps(620, T_CRIT - 0.2, 40).slice(1)];
stage.add(fatLine([...domeT.flatMap((t) => at(sat(t).f)), ...at({ T: T_CRIT, p: P_CRIT, v: V_CRIT })], { color: M.blue, width: 3 }));
stage.add(fatLine([...domeT.flatMap((t) => at(sat(t).g)), ...at({ T: T_CRIT, p: P_CRIT, v: V_CRIT })], { color: M.gold, width: 3 }));
const top = stage.bead(0.085, M.white, false);
top.position.set(...at({ T: T_CRIT, p: P_CRIT, v: V_CRIT }));
const place = (o, q, dx = 0, dy = 0, dz = 0) => o.position.set(q[0] + dx, q[1] + dy, q[2] + dz);
const topTag = stage.tag('critical point', { cls: 'part', rank: 5 });
place(topTag, at({ T: T_CRIT, p: P_CRIT, v: V_CRIT }), 0, 0.38, 0);
const areas = [
  ['liquid', 'var(--blue)', at(atTP(C0 + 120, 12)), -0.05],
  ['liquid + vapour', 'var(--text)', at({ T: C0 + 150, p: psat(C0 + 150), v: 0.02 }), 0],
  ['vapour', 'var(--gold)', at(atTP(C0 + 420, 0.03)), 0],
].map(([text, color, q, dx]) => {
  const o = stage.tag(text, { cls: 'part', color, rank: 4 });
  place(o, q, dx, 0.12);
  return o;
});

// Axes: each one is drawn on the edge of the box that is nearest the viewer's side of the picture.
const TICKS = {
  x: [0.001, 0.01, 0.1, 1, 10, 100].map((v) => [X(v), String(v)]),
  y: [[0.001, '1 kPa'], [0.01, '10 kPa'], [0.1, '100 kPa'], [1, '1 MPa'], [10, '10 MPa']].map(([p, t]) => [Y(p), t]),
  z: [0, 100, 200, 300, 400, 500, 600].map((c) => [Z(C0 + c), String(c)]),
};
const ticks = Object.fromEntries(Object.entries(TICKS).map(([k, list]) => [k, list.map(([u, text]) => Object.assign(stage.tag(text, { cls: 'tick', rank: 3 }), { u }))]));
const names = Object.fromEntries([['x', 'v', 'm³/kg'], ['y', 'P', ''], ['z', 'T', '°C']].map(([k, name, unit]) => {
  const o = stage.tag(name, { cls: 'name', rank: 4 });
  if (unit) o.element.append(Object.assign(document.createElement('span'), { textContent: ` (${unit})` }));
  return [k, o];
}));
const frameLine = stage.add(fatSegments(new Array(18).fill(0), { color: M.white, width: 1.8, opacity: 0.55 }));
const walls = Object.fromEntries(['x', 'y', 'z'].map((k) => {
  const seg = [];
  const [x0, x1] = box.x;
  const [y0, y1] = box.y;
  const [z0, z1] = box.z;
  if (k === 'z') { for (const [u] of TICKS.x) seg.push(u, y0, z1, u, y1, z1); for (const [u] of TICKS.y) seg.push(x0, u, z1, x1, u, z1); }
  if (k === 'y') { for (const [u] of TICKS.x) seg.push(u, y0, z0, u, y0, z1); for (const [u] of TICKS.z) seg.push(x0, y0, u, x1, y0, u); }
  if (k === 'x') { for (const [u] of TICKS.z) seg.push(x0, y0, u, x0, y1, u); for (const [u] of TICKS.y) seg.push(x0, u, z0, x0, u, z1); }
  return [k, stage.add(fatSegments(seg, { color: M.blueD, width: 1.1, opacity: 0.22 }))];
}));

// ------------------------------------------------------------------------------- the water
const T0 = C0 + 20;
const COLD = atTP(T0, 0.101325).v;
const CASES = { pan: { p: 0.101325 }, boiler: { p: 10 }, super: { p: 25 }, tank: { fill: 5 } };
const s = { mode: 'pan', p: 0.101325, fill: 5, q: 0, playing: true, rate: 1, wait: 0 };
const WATCH = 15; // seconds for one run
let path = [];
let facts = {};
const sealed = () => s.mode === 'tank';

const past = stage.strand(420, () => 1, { width: 4.6, answer: false });
const ahead = stage.strand(420, () => 0.45, { width: 2.4, answer: false });
for (const o of [past, ahead]) Object.assign(o.line, { renderOrder: 6 }).material.depthTest = false;
const dot = stage.bead(0.13, M.yellow, false);
dot.renderOrder = 7;
dot.material.depthTest = false;
dot.material.transparent = true;
const live = stage.tag('', { cls: 'live', rank: 9, color: 'var(--yellow)' });

function build(keep) {
  const f = keep && path.length ? s.q / path.at(-1).q : 0;
  path = sealed() ? isochore((COLD * 100) / s.fill, T0, T[1], P[1]) : isobar(s.p, T0, T[1]);
  s.q = f * path.at(-1).q;
  const two = path.filter((r) => r.x !== undefined);
  facts = { end: path.at(-1), first: two[0], last: two.at(-1), vMax: Math.max(...path.map((r) => r.v)) };
  setup();
}
const point = (q) => {
  const r = along(path, q);
  return clampP(r) && at(r);
};
/** Spread the points of a strand evenly over the path's own samples, so a corner stays a corner. */
function drawPath(now) {
  const n = path.length - 1;
  const place3 = (i) => { const r = path[Math.min(n, Math.max(0, i))]; return r.p < P[0] ? null : at(r); };
  const here = point(s.q);
  past.draw((i, f) => (f === 1 ? here : (() => { const u = f * now.i; const a = Math.floor(u); const [A, B] = [place3(a), a + 1 > now.i ? here : place3(a + 1)]; const g = a + 1 > now.i ? (u - a) / Math.max(1e-9, now.i - a) : u - a; return A && B ? A.map((c, k) => c + g * (B[k] - c)) : A; })()));
  ahead.draw((i, f) => (f === 0 ? here : (() => { const u = now.i + f * (n - now.i); const a = Math.floor(u); const [A, B] = [a < now.i ? here : place3(a), place3(a + 1)]; const g = a < now.i ? (u - now.i) / Math.max(1e-9, a + 1 - now.i) : u - a; return A && B ? A.map((c, k) => c + g * (B[k] - c)) : A; })()));
  if (here) dot.position.set(...here);
}

// ------------------------------------------------------------------------------- views
const rig = createRig({ camera, controls, onView: (v) => { for (const b of document.querySelectorAll('#views button')) b.setAttribute('aria-pressed', String(b.dataset.view === v)); } });
rig.enter({
  space: { dir: [0.62, 0.46, 0.78], at: [0, -0.15, 0], w: 6.1, h: 4.9 },
  pv: { flat: true, fov: 1.5, dir: [0, 0, 1], at: [-0.55, -0.2, 0], w: 6.1, h: 4 },
  tv: { flat: true, fov: 1.5, dir: [0, 1, 0.001], at: [-0.4, 0, 0.25], w: 6, h: 4.4 },
  pt: { flat: true, fov: 1.5, dir: [1, 0, 0.001], at: [0, -0.2, 0.2], w: 4.8, h: 4 },
}, 'space');
$('views').addEventListener('click', (e) => e.target.dataset.view && rig.go(e.target.dataset.view));

const look = new THREE.Vector3();
const side = new THREE.Vector3();
const up = new THREE.Vector3();
function face() {
  look.copy(camera.position).sub(controls.target).normalize();
  side.setFromMatrixColumn(camera.matrixWorld, 0);
  const [fx, fy, fz] = look.toArray().map(Math.abs);
  const front = fz > 0.985;
  const end = fx > 0.97;
  const above = fy > 0.97;
  walls.z.visible = !above && !end;
  walls.x.visible = !above && !front;
  walls.y.visible = !front && !end;
  walls.z.position.z = look.z > 0 ? 0 : box.z[0] - box.z[1];
  walls.x.position.x = look.x > 0 ? 0 : box.x[1] - box.x[0];
  const flat = Math.max(front, end, above);
  for (const [o, base] of lines) o.material.opacity = base * (flat ? 1.5 : 1);
  for (const o of sheets) o.material.opacity = flat ? 0.2 : 0.42;
  const [y0, y1] = box.y;
  const zx = look.z >= 0 ? box.z[0] : box.z[1];
  const xz = look.x >= 0 && !above ? box.x[1] : box.x[0];
  let best = null;
  for (const ex of box.x) for (const ez of box.z) {
    const d = ex * side.x + ez * side.z;
    if (!best || d < best[2]) best = [ex, ez, d];
  }
  const [yx, yz] = best;
  const show = { x: !end, y: !above, z: !front };
  const out = above ? 0 : 0.3;
  for (const o of ticks.x) o.position.set(o.u, y0 - out, zx + (above ? 0.32 : 0));
  for (const o of ticks.y) o.position.set(yx - side.x * 0.55, o.u, yz - side.z * 0.55);
  for (const o of ticks.z) o.position.set(xz - (above ? 0.36 : 0), y0 - out, o.u);
  for (const k of ['x', 'y', 'z']) { for (const o of ticks[k]) stage.show(o, show[k]); stage.show(names[k], show[k]); }
  names.x.position.set(0, y0 - (above ? 0 : 0.8), zx + (above ? 0.8 : 0));
  names.y.position.set(yx, y1 + 0.4, yz);
  names.z.position.set(xz - (above ? 0.95 : 0), y0 - (above ? 0 : 0.8), 0);
  setFatSegments(frameLine, [...(end ? [] : [box.x[0], y0, zx, box.x[1], y0, zx]), ...(above ? [] : [yx, y0, yz, yx, y1, yz]), ...(front ? [] : [xz, y0, box.z[0], xz, y0, box.z[1]])]);
  stage.show(areas[1], !end);
  stage.show(areas[0], !front && !above);
  stage.show(topTag, true);
}

// ------------------------------------------------------------------------------- the hand
const spot = new THREE.Vector3();
const onScreen = (q) => { spot.set(...q).project(camera); const r = canvas.getBoundingClientRect(); return [((spot.x + 1) / 2) * r.width + r.left, ((1 - spot.y) / 2) * r.height + r.top]; };
const nearDot = (e) => { const [x, y] = onScreen(dot.position.toArray()); return Math.hypot(e.clientX - x, e.clientY - y) < (e.pointerType === 'mouse' ? 18 : 34); };
let held = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.button || !nearDot(e)) return;
  e.stopImmediatePropagation();
  canvas.setPointerCapture(e.pointerId);
  held = e.pointerId;
  setPlaying(false);
  canvas.style.cursor = 'grabbing';
}, true);
canvas.addEventListener('pointermove', (e) => {
  if (held === null) { if (e.pointerType === 'mouse' && !e.buttons) canvas.style.cursor = nearDot(e) ? 'grab' : ''; return; }
  if (e.pointerId !== held) return;
  // The nearest place on the path, looking only near the dot so that it never jumps to another branch.
  const now = Math.round(along(path, s.q).i);
  let best = [now, Infinity];
  for (let i = Math.max(0, now - 70); i <= Math.min(path.length - 1, now + 70); i++) {
    if (path[i].p < P[0]) continue;
    const [x, y] = onScreen(at(path[i]));
    const d = Math.hypot(e.clientX - x, e.clientY - y) + 0.004 * Math.abs(i - now);
    if (d < best[1]) best = [i, d];
  }
  s.q = path[best[0]].q;
});
const drop = (e) => { if (held !== null && e.pointerId === held) { held = null; canvas.style.cursor = ''; } };
canvas.addEventListener('pointerup', drop);
canvas.addEventListener('pointercancel', drop);

// ------------------------------------------------------------------------------- panels
const tex = (el, t) => katex.render(t, el, { throwOnError: false });
const num = (v, d = 3) => {
  const digits = Math.max(0, d - 1 - Math.floor(Math.log10(Math.abs(v) || 1) + 1e-9));
  const [a, b] = Number(v.toPrecision(d)).toFixed(Math.min(6, digits)).split('.');
  return a.replace(/\B(?=(\d{3})+$)/g, ',') + (b ? `.${b}` : '');
};
const kPa = (p) => (p < 1 ? `${num(p * 1000)} kPa` : `${num(p)} MPa`);
const deg = (t) => `${(t - C0).toFixed(1)} °C`;
const litres = (v) => (v < 0.01 ? `${num(v * 1000)} L` : v < 1 ? `${num(v * 1000)} L` : `${num(v)} m³`);
const NAME = { liquid: ['liquid', 'var(--blue)'], mixture: ['liquid + vapour', 'var(--text)'], vapour: ['vapour', 'var(--gold)'], supercritical: ['supercritical', 'var(--text)'] };

function coach() {
  const { first, last } = facts;
  if (!sealed()) {
    if (!first) return ['No boiling at all', `Above ${num(P_CRIT, 4)} MPa the path goes round the end of the dome. Dense water thins into steam with no surface between them, and the temperature never stops rising. Supercritical power stations heat water this way.`];
    const boil = last.q - first.q;
    return [`Boiling holds at ${deg(first.T)}`, `The heater never changes. On the flat part all of its heat turns liquid into vapour, ${num(boil)} kJ of it, and none raises the temperature. Each litre of boiling liquid becomes ${num(last.v / first.v)} litres of vapour. ${s.p > 1 ? 'Higher pressure boils hotter, with less heat and less swelling.' : 'From the front this is the P–v diagram. From above it is T–v.'}`];
  }
  if (last.x > 0.5) return [`Dry at ${deg(last.T)}`, `The tank cannot grow, so boiling raises the pressure, and the pressure raises the boiling point. The water climbs along the dome until the last drop is gone. After that the pressure rises far more slowly.`];
  const rate = path.findIndex((r) => r === last);
  const [a, b] = [path[Math.min(rate + 2, path.length - 2)], path[Math.min(rate + 6, path.length - 1)]];
  return [`Full of liquid at ${deg(last.T)}`, `Warm water swells. This tank started with enough to squeeze out the last of its vapour. From there each degree adds about ${num((b.p - a.p) / (b.T - a.T), 2)} MPa. That is why a closed heating system has a relief valve.`];
}
function setup() {
  $('f-p').hidden = sealed();
  $('f-fill').hidden = !sealed();
  $('s-p').value = lg(s.p);
  $('s-fill').value = s.fill;
  $('p-out').textContent = kPa(s.p);
  $('fill-out').textContent = `${s.fill} %`;
  for (const b of document.querySelectorAll('#presets button')) b.setAttribute('aria-pressed', String(b.dataset.case === s.mode && (sealed() || Math.abs(CASES[s.mode].p / s.p - 1) < 0.01)));
  [$('coach-title').textContent, $('coach').textContent] = coach();
  tex($('eq'), sealed() ? String.raw`q = \Delta u \quad (v\ \text{fixed})` : String.raw`q = \Delta h \quad (P\ \text{fixed})`);
  $('scale').textContent = `to scale: full height ${litres(facts.vMax)}`;
}
$('live').innerHTML = [['ph', 'state'], ['T', 'temperature T'], ['P', 'pressure P'], ['v', 'volume v'], ['x', 'quality x'], ['q', 'heat added q']]
  .map(([id, name]) => `<dt${id === 'q' ? ' class="sum"' : ''}>${name}</dt><dd id="r-${id}"${id === 'q' ? ' class="sum"' : ''}></dd>`).join('');

const setPlaying = (on) => { s.playing = on; $('play').textContent = on ? 'Pause' : 'Play'; };
$('play').addEventListener('click', () => {
  if (!s.playing && s.q >= path.at(-1).q * 0.9999) s.q = 0;
  setPlaying(!s.playing);
});
$('slow').addEventListener('click', (e) => { s.rate = s.rate === 1 ? 0.25 : 1; e.target.setAttribute('aria-pressed', String(s.rate !== 1)); });
$('presets').addEventListener('click', (e) => {
  const id = e.target.dataset.case;
  if (!id) return;
  Object.assign(s, { mode: id, q: 0 }, CASES[id]);
  build(false);
  setPlaying(!still);
});
$('s-p').addEventListener('input', (e) => { s.p = 10 ** Number(e.target.value); build(true); });
$('s-fill').addEventListener('input', (e) => { s.fill = Number(e.target.value); build(true); });
addEventListener('keydown', (e) => { if (e.code === 'Space' && !/BUTTON|INPUT/.test(e.target.tagName)) { e.preventDefault(); $('play').click(); } });

// ------------------------------------------------------------------------------- each frame
const vessel = createVessel($('cyl'), tint);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function draw() {
  const now = along(path, s.q);
  drawPath(now);
  const name = phase(now);
  const [text, color] = NAME[name];
  $('r-ph').textContent = text;
  $('r-ph').style.color = color;
  $('r-T').textContent = deg(now.T);
  $('r-P').textContent = kPa(now.p);
  $('r-v').textContent = `${num(now.v)} m³/kg`;
  $('r-x').textContent = now.x === undefined ? '–' : now.x.toFixed(3);
  $('r-q').textContent = `${num(now.q, 4)} kJ/kg`;
  $('litres').textContent = litres(now.v);
  stage.say(live, now.x === undefined || now.x <= 0 || now.x >= 1 ? `${deg(now.T)}, ${kPa(now.p)}` : `${deg(now.T)}, x = ${now.x.toFixed(2)}`);
  live.position.copy(dot.position).addScaledVector(up.setFromMatrixColumn(camera.matrixWorld, 1), 0.5);
  // Near the side of the picture the label leans inward, so that it is never cut off.
  const [px] = onScreen(live.position.toArray());
  const half = live.element.offsetWidth / 2 + 6;
  live.center.x = 0.5 - THREE.MathUtils.clamp(Math.max(rig.free.left + half - px, 0) - Math.max(px + half - rig.free.right, 0), -half, half) / (2 * half - 12);
  vessel.draw(now, facts.vMax, sealed(), now.x === undefined ? 0 : sat(Math.min(now.T, T_CRIT)).f.v);
}
let lastTime = performance.now();
function frame(time) {
  const dt = Math.min(0.05, (time - lastTime) / 1000);
  lastTime = time;
  if (s.playing && held === null) {
    s.q += (dt * s.rate * path.at(-1).q) / WATCH;
    if (s.q >= path.at(-1).q) { s.q = path.at(-1).q; setPlaying(false); }
  }
  rig.step(dt);
  camera.updateMatrixWorld();
  face();
  draw();
  stage.settleTags(camera, rig.free, []);
  renderer.render(scene, camera);
  labels.render(scene, camera);
  requestAnimationFrame(frame);
}
build(false);
setPlaying(!still);
requestAnimationFrame(frame);
document.fonts?.ready.then(() => { for (const o of stage.tags) o.userData.w = 0; rig.go(rig.view || 'space', true); });
window.__trial = { s, rig, build, path: () => path, setPlaying, dot, onScreen, facts: () => facts };
