#!/usr/bin/env node
/**
 * Draws the notes' figures from the course's own models and writes them into the notes between
 * `<!-- fig:name -->` and `<!-- /fig -->`. Run it after a model changes: `npm run figures`. `--check` only compares.
 */
import fs from 'node:fs';
import { EUTECTIC, LINES } from '@flux/subjects/matsci/eutectic.js';
import { mie } from '@flux/subjects/matsci/bonding.js';
import { STRUCTURES, cutCell } from '@flux/subjects/matsci/crystal.js';
import { boundaries, gLiquid, gSolid, phaseState } from '@flux/subjects/matsci/phasediagram.js';
import { A1, CARBON, COLD, MS, endOf, temperatureOn, timeTo } from '@flux/subjects/matsci/steel.js';

const W = 360;
const H = 250;
const BOX = { x0: 44, x1: 350, y0: 12, y1: 206 };
const HUE = { red: 'var(--red)', blue: 'var(--blue)', green: 'var(--green)', yellow: 'var(--yellow)', gold: 'var(--gold)', text: 'var(--text)', muted: 'var(--text-muted)' };
const n1 = (v) => String(Math.round(v * 10) / 10);

function chart([a, b], [lo, hi], { x, y, xt = [], yt = [] }) {
  const X = (v) => BOX.x0 + ((v - a) / (b - a)) * (BOX.x1 - BOX.x0);
  const Y = (v) => BOX.y1 - ((v - lo) / (hi - lo)) * (BOX.y1 - BOX.y0);
  const out = [];
  const pts = (l) => l.map(([u, v]) => `${n1(X(u))},${n1(Y(v))}`).join(' ');
  const text = (s, u, v, c = 'text', o = {}) => out.push(`<text x="${n1(X(u) + (o.dx || 0))}" y="${n1(Y(v) + (o.dy || 0))}" fill="${HUE[c]}" text-anchor="${o.at || 'middle'}">${s}</text>`);
  const line = (l, c = 'text', w = 1.8, dash = '') => out.push(`<polyline points="${pts(l)}" fill="none" stroke="${HUE[c]}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`);
  const area = (l, c, f) => out.push(`<polygon points="${pts(l)}" fill="${HUE[c]}" fill-opacity="${f}"/>`);
  const dot = (u, v, c = 'yellow') => out.push(`<circle cx="${n1(X(u))}" cy="${n1(Y(v))}" r="4" fill="${HUE[c]}"/>`);
  const done = (label) => {
    const axes = `<path d="M${BOX.x0} ${BOX.y0}V${BOX.y1}H${BOX.x1}" fill="none" stroke="${HUE.muted}"/>`;
    const ticks = xt.map(([v, s = v]) => `<text x="${n1(X(v))}" y="${BOX.y1 + 16}" fill="${HUE.muted}" text-anchor="middle">${s}</text>`).join('') + yt.map((v) => `<text x="${BOX.x0 - 5}" y="${n1(Y(v) + 4)}" fill="${HUE.muted}" text-anchor="end">${v}</text>`).join('');
    const names = `<text x="${(BOX.x0 + BOX.x1) / 2}" y="${H - 8}" fill="${HUE.muted}" text-anchor="middle">${x}</text>${y ? `<text x="${BOX.x0 + 6}" y="${BOX.y0 + 6}" fill="${HUE.muted}">${y}</text>` : ''}`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${out.join('')}${axes}${ticks}${names}</svg>`;
  };
  return { X, Y, text, line, area, dot, done };
}

function tangent() {
  const T = 1550;
  const c = phaseState({ x0: 0.5, T });
  const t = c.tangentLine;
  // Heights are measured from the common tangent and stretched, because the curves are nearly the same.
  const over = (g) => Array.from({ length: 81 }, (_, i) => { const x = 0.34 + (0.34 * i) / 80; return [100 * x, g(x, T) - (t.slope * x + t.intercept)]; });
  const [L, S] = [over(gLiquid), over(gSolid)];
  const top = 420;
  const C = chart([34, 68], [-90, top], { x: 'nickel (atom %)', y: 'Gibbs energy above the tangent', xt: [[40], [50], [60]] });
  C.line(L.filter(([, g]) => g < top), 'red', 2.4);
  C.line(S.filter(([, g]) => g < top), 'blue', 2.4);
  C.line([[34, 0], [68, 0]], 'yellow', 1.6, '5 4');
  for (const [x, col, s] of [[c.xL, 'red', '47.1'], [c.xS, 'blue', '54.1']]) { C.dot(100 * x, 0, col); C.text(s, 100 * x, 0, col, { dy: 20 }); }
  C.text('liquid', 38.2, 90, 'red', { dx: -8, dy: 10 });
  C.text('solid α', 64, 90, 'blue', { dx: 4, dy: 10 });
  return C.done('Energy curves of liquid and solid copper–nickel at 1550 K, with one line touching both, at 47.1 and 54.1 percent nickel');
}

const flip = (l) => l.map(([T, w]) => [w, T]);
function eutectic() {
  const L = Object.fromEntries(Object.entries(LINES).map(([k, l]) => [k, flip(l)]));
  const C = chart([0, 100], [150, 350], { x: 'tin (mass %)', y: '°C', xt: [[0], [20], [40], [60], [80], [100]], yt: [200, 250, 300] });
  C.area([...L.alphaLiquid, ...[...L.betaLiquid].reverse(), [100, 350], [0, 350]], 'red', 0.13);
  C.area([...L.alphaSolid, ...L.alphaLimit, [0, 150]], 'blue', 0.25);
  C.area([...L.betaSolid, ...L.betaLimit, [100, 150]], 'green', 0.3);
  for (const l of Object.values(L)) C.line(l);
  C.line([[EUTECTIC.alpha, 183], [EUTECTIC.beta, 183]], 'yellow', 2.4);
  C.dot(61.9, 183);
  C.text('liquid', 62, 290, 'red');
  C.text('α', 7, 215, 'blue');
  C.text('α + liquid', 30, 208);
  C.text('β + liquid', 84, 194, 'text', { dx: 4, dy: 7 });
  C.text('α + β', 42, 161);
  C.text('19', 19, 183, 'yellow', { dy: 15, dx: 9 });
  C.text('61.9', 61.9, 183, 'yellow', { dy: 17 });
  C.text('97', 97, 183, 'yellow', { dy: 15, dx: -10 });
  return C.done('The lead–tin diagram, with the eutectic at 61.9 percent tin and 183 °C');
}

function iron() {
  const { ferrite: f, eutectoid: e } = CARBON;
  const C = chart([0, 1.4], [600, 1000], { x: 'carbon (mass %)', y: '°C', xt: [[0], [0.4], [0.76], [1.2]], yt: [700, 800, 900] });
  // Straight lines between known points: 912 °C for pure iron, 727 °C and 0.76% at the eutectoid, 2.14% at 1147 °C.
  const acm = (T) => e + ((T - 727) / (1147 - 727)) * (2.14 - e);
  const T1 = 727 + ((1.4 - e) / (2.14 - e)) * 420;
  C.area([[0, 912], [e, 727], [1.4, T1], [1.4, 1000], [0, 1000]], 'red', 0.13);
  C.area([[0, 912], [f, 727], [0, 600]], 'blue', 0.4);
  C.line([[0, 912], [e, 727], [acm(T1), T1]]);
  C.line([[0, 912], [f, 727], [0.005, 600]]);
  C.line([[f, 727], [1.4, 727]], 'yellow', 2.4);
  C.dot(e, 727);
  C.text('austenite', 0.72, 900, 'red');
  C.text('ferrite +', 0.21, 775, 'text'); C.text('austenite', 0.21, 775, 'text', { dy: 14 });
  C.text('austenite +', 1.2, 775, 'text'); C.text('cementite', 1.2, 775, 'text', { dy: 14 });
  C.text('ferrite + cementite', 0.7, 655);
  C.text('727 °C', 1.22, 727, 'yellow', { dy: 16 });
  return C.done('The steel part of the iron–carbon diagram, with the eutectoid at 0.76 percent carbon and 727 °C');
}

function ttt() {
  const lg = Math.log10;
  const [lo, hi] = [-1, 4.3];
  const curve = (s) => { const l = []; for (let T = A1 - 1; T >= MS; T -= 4) { const v = lg(timeTo(T, s)); if (v < hi) l.push([v, T]); } return l; };
  const C = chart([lo, hi], [0, 850], { x: 'time since 727 °C (log scale)', y: '°C', xt: [[0, '1 s'], [1, '10 s'], [lg(60), '1 min'], [lg(600), '10 min'], [lg(3600), '1 h']], yt: [200, 400, 600] });
  C.area([[lo, 0], [hi, 0], [hi, MS], [lo, MS]], 'text', 0.09);
  C.line(curve(0.01), 'text', 2);
  C.line(curve(0.99), 'text', 2);
  C.line([[lo, A1], [hi, A1]], 'muted', 1);
  const run = (p) => Array.from({ length: 120 }, (_, i) => { const v = lo + (i / 119) * (lg(endOf(p)) - lo); return [v, temperatureOn(p, 10 ** v)]; });
  C.line(run({ cool: 707 / 400, hold: COLD, wait: 0 }), 'red', 2.6);
  C.line(run({ cool: 77 / 400, hold: 650, wait: 40 }), 'blue', 2.6);
  C.line(run({ cool: 407 / 400, hold: 320, wait: 300 }), 'green', 2.6);
  C.text('1', -0.42, 430, 'red'); C.text('2', 0.05, 668, 'blue'); C.text('3', 0.45, 336, 'green');
  C.text('1%', 0.3, 540, 'text', { dy: 4 });
  C.text('99%', 1.18, 540, 'text', { dx: 2, dy: 4 });
  C.text('martensite', 3.6, 120, 'muted');
  return C.done('Time–temperature diagram of 0.76 percent carbon steel with three cooling paths');
}

const svg = (h, label, body) => `<svg viewBox="0 0 ${W} ${h}" role="img" aria-label="${label}">${body.join('')}</svg>`;
const label = (s, x, y, c = 'text', at = 'middle') => `<text x="${n1(x)}" y="${n1(y)}" fill="${HUE[c]}" text-anchor="${at}">${s}</text>`;
const path = (l, c, w = 1.8, o = '') => `<polyline points="${l.map((p) => p.map(n1).join(',')).join(' ')}" fill="none" stroke="${HUE[c]}" stroke-width="${w}"${o}/>`;

function well() {
  const w = mie({ E0: 5.424, r0: 2.36, n: 1, m: 9 });
  const C = chart([1.4, 6], [-6.6, 2.4], { x: 'distance between the ions (Å)', y: 'energy (eV)', xt: [[2], [3], [4], [5]], yt: [-6, -4, -2, 0, 2] });
  const run = (f, a, b) => Array.from({ length: 121 }, (_, i) => { const r = a + ((b - a) * i) / 120; return [r, f(r)]; }).filter(([, u]) => u < 2.4);
  C.line([[1.4, 0], [6, 0]], 'muted', 1);
  C.line(run((r) => -w.E0 + 0.5 * w.k * (r - 2.36) ** 2, 1.4, 3.7), 'green', 1.8, '5 4');
  C.line(run(w.U, 1.4, 6), 'text', 2.6);
  C.line([[2.36, 0], [2.36, -w.E0]], 'blue', 2.4);
  const s = -w.F(3.3);
  C.line([[2.75, w.U(3.3) - 0.55 * s], [3.95, w.U(3.3) + 0.65 * s]], 'red', 2.6);
  C.dot(3.3, w.U(3.3));
  C.text('depth', 2.36, -1.6, 'blue', { dx: 6, at: 'start' });
  C.text('spring', 3.62, 1.5, 'green', { dx: 6, at: 'start' });
  C.text('slope: the force', 3.75, -4.4, 'red', { dx: 4, at: 'start' });
  C.text('2.36', 2.36, -6.2, 'blue');
  return C.done('Energy of a sodium and a chloride ion against distance, with its depth, a tangent whose slope is the force, and a parabola that fits the bottom');
}

/** The flat cut through each cubic cell that holds the line along which atoms touch, to one scale. */
function touch() {
  const a = 78;
  const base = 128;
  const out = [];
  [['sc', a, 30, 'Simple cubic', 'a face', 'a = 2R'], ['bcc', a * Math.SQRT2, 126, 'Body-centred', 'corner to corner', '√3 a = 4R'], ['fcc', a, 256, 'Face-centred', 'a face', '√2 a = 4R']].forEach(([st, w, x, name, where, rule]) => {
    const r = a / STRUCTURES[st].aOfR(1);
    const at = [[x, base], [x + w, base], [x, base - a], [x + w, base - a]];
    out.push(`<clipPath id="cut-${st}"><rect x="${n1(x)}" y="${base - a}" width="${n1(w)}" height="${a}"/></clipPath><g clip-path="url(#cut-${st})">${at.map(([p, q]) => `<circle cx="${n1(p)}" cy="${n1(q)}" r="${n1(r)}" fill="${HUE.blue}" fill-opacity=".45"/>`).join('')}${st === 'sc' ? '' : `<circle cx="${n1(x + w / 2)}" cy="${base - a / 2}" r="${n1(r)}" fill="${HUE.gold}" fill-opacity=".55"/>`}</g>`);
    out.push(`<rect x="${n1(x)}" y="${base - a}" width="${n1(w)}" height="${a}" fill="none" stroke="${HUE.text}" stroke-width="1.4"/>`);
    out.push(path(st === 'sc' ? [[x, base], [x + w, base]] : [[x, base], [x + w, base - a]], 'yellow', 3));
    out.push(label(name, x + w / 2, 24), label(where, x + w / 2, 40, 'muted'), label(rule, x + w / 2, base + 22, 'yellow'));
  });
  return svg(160, 'Cuts through a simple cubic, a body-centred and a face-centred cell, each with the line along which atoms touch', out);
}

function planes() {
  const L = 66;
  const out = [];
  [[1, 0, 0], [1, 1, 0], [1, 1, 1]].forEach((hkl, i) => {
    const [ox, oy] = [46 + i * 116, 104];
    // a₁ toward you and to the left, a₂ to the right, a₃ up.
    const P = ([p, q, r]) => [ox + L * (q - 0.42 * p), oy + L * (0.36 * p - r)];
    for (const u of [0, 1]) for (const v of [0, 1]) for (const e of [[[0, u, v], [1, u, v]], [[u, 0, v], [u, 1, v]], [[u, v, 0], [u, v, 1]]]) out.push(path(e.map(P), 'muted', 1.2, e.some((p) => p.every((c) => c === 0)) ? ' stroke-dasharray="3 3"' : ''));
    out.push(`<polygon points="${cutCell(...hkl, 1).map((p) => P(p).map(n1).join(',')).join(' ')}" fill="${HUE.green}" fill-opacity=".35" stroke="${HUE.green}" stroke-width="2"/>`);
    out.push(label(`(${hkl.join(' ')})`, ox + 0.3 * L, 160, 'green'));
    if (!i) for (const [s, p, dx, dy] of [['a₁', [1, 0, 0], -4, 13], ['a₂', [0, 1, 0], 11, 5], ['a₃', [0, 0, 1], -10, -3]]) { const [x, y] = P(p); out.push(label(s, x + dx, y + dy, 'muted')); }
  });
  return svg(172, 'The planes (1 0 0), (1 1 0) and (1 1 1) in a cube', out);
}

function bragg() {
  const [cx, top, d] = [180, 92, 62];
  const th = (28 * Math.PI) / 180;
  const [c, s] = [Math.cos(th), Math.sin(th)];
  const out = [];
  for (const y of [top, top + d]) { out.push(path([[16, y], [344, y]], 'muted', 1)); for (let i = -3; i <= 3; i++) out.push(`<circle cx="${cx + i * 48}" cy="${y}" r="4.5" fill="${HUE.blue}"/>`); }
  for (const [y, len] of [[top, 150], [top + d, 178]]) out.push(path([[cx - len * c, y - len * s], [cx, y], [cx + len * c, y - len * s]], 'text', 1.8));
  const e = d * s;
  const foot = (k) => [cx + k * e * c, top + d - e * s];
  out.push(path([foot(-1), [cx, top + d], foot(1)], 'red', 4), path([[cx, top], foot(-1)], 'muted', 1.2, ' stroke-dasharray="4 3"'), path([[cx, top], foot(1)], 'muted', 1.2, ' stroke-dasharray="4 3"'));
  out.push(path([[cx, top], [cx, top + d]], 'yellow', 1.6), label('d', cx + 5, top + 20, 'yellow', 'start'));
  out.push(label('d sin θ', cx - 34, top + d + 19, 'red', 'end'), label('d sin θ', cx + 34, top + d + 19, 'red', 'start'), label('θ', cx - 62, top - 9), label('in', 34, 26, 'muted'), label('out', 326, 26, 'muted'));
  return svg(186, 'Two layers of atoms a distance d apart. The ray from the lower layer travels d sin θ further on the way in and again on the way out', out);
}

const FILES = { 'u1-bonding.html': { well, touch, planes, bragg }, 'u3-phase-diagrams.html': { tangent, eutectic, iron, ttt } };
const check = process.argv.includes('--check');
let total = 0;
for (const [name, FIG] of Object.entries(FILES)) {
  const file = new URL(`../src/notes/content/${name}`, import.meta.url);
  const old = fs.readFileSync(file, 'utf8');
  let used = 0;
  const next = old.replace(/<!-- fig:(\w+) -->[\s\S]*?<!-- \/fig -->/g, (_, id) => { used++; return `<!-- fig:${id} -->${FIG[id]()}<!-- /fig -->`; });
  if (used !== Object.keys(FIG).length) { console.error(`figures: ${name} has ${used} of its ${Object.keys(FIG).length}`); process.exit(1); }
  if (check && next !== old) { console.error(`figures: ${name} differs from the models. Run npm run figures.`); process.exit(1); }
  if (!check) fs.writeFileSync(file, next);
  total += used;
}
console.log(`figures: ${total} ${check ? 'match the models' : 'drawn'}`);
