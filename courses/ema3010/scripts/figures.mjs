#!/usr/bin/env node
/**
 * Draws the notes' figures from the course's own models and writes them into the notes between
 * `<!-- fig:name -->` and `<!-- /fig -->`. Run it after a model changes: `npm run figures`. `--check` only compares.
 */
import fs from 'node:fs';
import { EUTECTIC, LINES } from '@flux/subjects/matsci/eutectic.js';
import { mie } from '@flux/subjects/matsci/bonding.js';
import { chainsClosed, modulus as stiffness } from '@flux/subjects/matsci/polymer.js';
import { SODA, log10eta } from '@flux/subjects/matsci/glass.js';
import { compositeClosed } from '@flux/subjects/matsci/composite.js';
import { COUPLE, galvanicClosed } from '@flux/subjects/matsci/galvanic.js';
import { ALLOYS } from '@flux/subjects/matsci/fracture.js';
import { SMOOTH, cyclesTo, parisClosed } from '@flux/subjects/matsci/fatigue.js';
import { hoursAt, larsonMiller } from '@flux/subjects/matsci/creep.js';
import { COPPER, flow, headStart, softYield, worked } from '@flux/subjects/matsci/coldwork.js';
import { diffusivity, erf } from '@flux/subjects/matsci/diffusion.js';
import { METALS } from '@flux/subjects/matsci/hallpetch.js';
import { costAndGain, fraction, freeEnergy } from '@flux/subjects/matsci/vacancies.js';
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

/** Evenly spaced points on a curve. */
const trace = (f, a, b, n = 100) => Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return [x, f(x)]; });

function gibbs() {
  const [Q, T] = [0.25, 1000];
  const C = chart([0, 16], [-22, 22], { x: 'sites empty (%)', y: 'energy for each site (meV)', xt: [[0], [5], [10], [15]], yt: [-20, -10, 0, 10, 20] });
  const inside = (l) => l.filter(([, v]) => Math.abs(v) <= 21);
  const at = (f) => inside(trace((x) => 1000 * f(Math.max(x, 1e-6) / 100), 0, 16, 240));
  C.line([[0, 0], [16, 0]], 'muted', 1);
  C.line(at((c) => costAndGain(c, Q, T).cost).filter(([, v]) => v < 16), 'red', 2);
  C.line(at((c) => costAndGain(c, Q, T).gain), 'blue', 2);
  C.line(at((c) => freeEnergy(c, Q, T)), 'text', 2.8);
  const c = fraction(Q, T);
  C.dot(100 * c, 1000 * freeEnergy(c, Q, T));
  C.text('cost', 4.4, 13, 'red', { at: 'end' }); C.text('gain from disorder', 6.6, -17, 'blue', { at: 'start' }); C.text('sum', 14, -2.6); C.text('5.2%', 100 * c, -8.4, 'yellow');
  return C.done('Energy of a model crystal against its share of empty sites. The sum of the cost and the gain is lowest at 5.2 percent');
}

function wall() {
  // The series solution for a wall held at 1 and 0 that starts empty; s is Dt/L².
  const at = (x, s) => { let v = 1 - x; for (let n = 1; n < 90; n++) v -= (2 / (n * Math.PI)) * Math.sin(n * Math.PI * x) * Math.exp(-((n * Math.PI) ** 2) * s); return v; };
  const C = chart([0, 1], [0, 1.08], { x: 'depth, as a share of the wall', y: 'carbon', xt: [[0], [0.5], [1]], yt: [0, 0.5, 1] });
  C.line(trace((x) => at(x, 0.005), 0, 1), 'red', 2.2); C.line(trace((x) => at(x, 0.05), 0, 1), 'gold', 2.2); C.line([[0, 1], [1, 0]], 'yellow', 2.8);
  C.text('soon', 0.18, 0.12, 'red', { at: 'start' }); C.text('later', 0.4, 0.29, 'gold', { at: 'start' }); C.text('in the end', 0.53, 0.53, 'yellow', { at: 'start' });
  return C.done('Carbon across a wall at three times. The last is a straight line from 1 to 0');
}

function soak() {
  const D = diffusivity(900);
  const at = (x, h) => 1 - 0.8 * erf((x * 1e-3) / (2 * Math.sqrt(D * h * 3600)));
  const C = chart([0, 1.6], [0, 1.1], { x: 'depth (mm)', y: 'carbon (%)', xt: [[0], [0.5], [1], [1.5]], yt: [0.2, 0.6, 1] });
  C.line([[0, 0.6], [1.6, 0.6]], 'muted', 1, '4 4');
  for (const [h, c, x] of [[1, 'red', 0.139], [4, 'gold', 0.278], [16, 'yellow', 0.557]]) { C.line(trace((v) => at(v, h), 0, 1.6), c, 2.4); C.dot(x, 0.6, c); }
  C.text('1 h', 0.24, 0.3, 'red', { at: 'end', dy: 2 }); C.text('4 h', 0.45, 0.46, 'gold', { at: 'start' }); C.text('16 h', 0.8, 0.5, 'yellow', { at: 'start' });
  return C.done('Carbon against depth after 1, 4 and 16 hours at 900 °C. The 0.6 percent level is at 0.139, 0.278 and 0.557 mm');
}

function arrh() {
  // Iron's own atoms in austenite: D₀ = 5.0 × 10⁻⁵ m²/s and Q = 284 kJ/mol, a common textbook pair.
  const own = (k) => Math.log10(5e-5) - (284e3 / 8.314 / Math.LN10) * (k / 1000);
  const C = chart([0.7, 0.86], [-19, -9], { x: '1000 ÷ T (1/K), hotter to the left', y: 'D (m²/s)', xt: [[0.7], [0.75], [0.8], [0.85]], yt: [] });
  const c = (k) => Math.log10(diffusivity(1000 / k - 273.15));
  C.line(trace(c, 0.7, 0.86), 'gold', 2.6); C.line(trace(own, 0.7, 0.86), 'blue', 2.6);
  for (const e of [-18, -15, -12]) C.text(`10${String(-e).split('').reduce((s, d) => s + '⁰¹²³⁴⁵⁶⁷⁸⁹'[d], '⁻')}`, 0.7, e, 'muted', { at: 'end', dx: -5, dy: 4 });
  C.dot(1000 / 1173.15, c(1000 / 1173.15), 'gold'); C.text('900 °C', 1000 / 1173.15, c(1000 / 1173.15), 'gold', { dy: -10, at: 'end' });
  C.text('carbon', 0.76, c(0.76), 'gold', { dy: -10 }); C.text('iron’s own atoms', 0.765, own(0.765), 'blue', { dy: -12, at: 'start' });
  return C.done('The logarithm of the diffusivity against one over temperature is a straight line, for carbon in hot iron and for the iron atoms themselves, which lie far lower');
}

function schmid() {
  const pull = (f) => 1 / (Math.cos((f * Math.PI) / 180) * Math.sin((f * Math.PI) / 180));
  const C = chart([0, 90], [0, 10], { x: 'φ, from the pull to the plane’s normal (°)', y: 'pull that starts slip (MPa)', xt: [[0], [30], [45], [60], [90]], yt: [2, 4, 6, 8] });
  C.line(trace(pull, 0, 90, 360).filter(([, v]) => v < 9.6), 'text', 2.6);
  C.dot(45, 2); C.text('least at 45°: twice the critical shear', 47, 1.1, 'yellow', { dy: 2 });
  return C.done('The pull that starts slip against the tilt of the slip plane. It is least, 2 MPa, at 45 degrees and grows without limit toward 0 and 90');
}

/** An edge dislocation: the elastic solution, with ν = 1/3. Above, a row of atoms stands over the core. Below, the core lies between two. */
function edge() {
  const [a, cx, cy, nu] = [24, 180, 106, 1 / 3];
  const at = (x, y) => {
    const r2 = x * x + y * y;
    const u = (Math.atan2(y, x) + (x * y) / (2 * (1 - nu) * r2)) / (2 * Math.PI);
    const v = -(((1 - 2 * nu) / (4 * (1 - nu))) * Math.log(r2) + (x * x - y * y) / (4 * (1 - nu) * r2)) / (2 * Math.PI);
    return [cx + a * (x + u + (y > 0 ? -0.25 : 0.25)), cy - a * (y + v)];
  };
  const inside = ([x]) => x > 28 && x < 332;
  const rows = [0.5, 1.5, 2.5, 3.5];
  const steps = Array.from({ length: 15 }, (_, i) => i - 7);
  const above = steps.map((i) => rows.map((y) => at(i, y)));
  const below = steps.map((i) => rows.map((y) => at(i + 0.5, -y)));
  const out = [];
  for (const cols of [above, below]) {
    for (const c of cols) if (c.every(inside)) out.push(path(c, 'muted', 1));
    rows.forEach((_, k) => out.push(path(cols.map((c) => c[k]).filter(inside), 'muted', 1)));
  }
  out.push(path(above[7], 'yellow', 3), path([[22, cy], [338, cy]], 'green', 1.6, ' stroke-dasharray="6 4"'));
  for (const cols of [above, below]) cols.forEach((c, i) => c.filter(inside).forEach((p) => out.push(`<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="5.2" fill="${cols === above && i === 7 ? HUE.yellow : HUE.blue}"/>`)));
  out.push(label('dashed: the slip plane', 180, 218, 'green'));
  return svg(224, 'Rows of atoms with one extra half plane above, which ends in the middle of the crystal, on the slip plane', out);
}

function work() {
  const C = chart([0, 0.8], [0, 330], { x: 'true strain', y: 'true stress (MPa)', xt: [[0], [0.2], [0.4], [0.6], [0.8]], yt: [100, 200, 300] });
  C.line(trace((e) => flow(e), 0.2, 0.8), 'text', 1.6, '5 4');
  C.line([[0, 0], [0, softYield()], ...trace((e) => flow(e), 0, 0.2)], 'gold', 2.8);
  C.line([[0.2, flow(0.2)], [0.2, 0]], 'blue', 2.6);
  const neck = COPPER.n - headStart();
  C.line([[neck, 0], [neck, 300]], 'red', 1.4, '4 4');
  C.dot(0, softYield(), 'gold'); C.dot(0.2, flow(0.2));
  C.text('first pull', 0.1, 158, 'gold'); C.text('let go,', 0.215, 60, 'blue', { at: 'start' }); C.text('pull again', 0.215, 60, 'blue', { at: 'start', dy: 14 }); C.text('yields again', 0.22, 125, 'yellow', { at: 'start' }); C.text('necks', neck, 302, 'red', { dy: -4 });
  return C.done('Stress against strain for copper pulled to 0.2, let go and pulled again. It yields the second time at 144 MPa');
}

function anneal() {
  const f = (T) => worked({ e: Math.LN2, TC: T, t: 3600 }).sy;
  const C = chart([20, 740], [0, 330], { x: 'an hour in the furnace at (°C)', y: 'yield strength (MPa)', xt: [[100], [250], [400], [550], [700]], yt: [100, 200, 300] });
  C.area([[215, 0], [285, 0], [285, 300], [215, 300]], 'blue', 0.16);
  C.line(trace(f, 20, 740, 240), 'text', 2.8);
  C.text('recovery', 120, 240, 'gold', { dy: 4 }); C.text('new grains', 296, 180, 'blue', { at: 'start' }); C.text('grain growth', 560, 76, 'green');
  return C.done('Yield strength of drawn copper after an hour at each temperature: flat to about 210 °C, then a steep fall to 60 MPa by 280 °C, then a slow decline');
}

function petch() {
  const C = chart([0, 0.46], [0, 430], { x: 'grain size (µm), spaced as 1/√d', y: 'yield strength (MPa)', xt: [250, 50, 20, 10, 5].map((d) => [1 / Math.sqrt(d), d]), yt: [100, 200, 300, 400] });
  for (const [id, c, x] of [['steel', 'text', 0.24], ['titanium', 'gold', 0.44], ['copper', 'red', 0.36]]) { const m = METALS[id]; const y = (v) => m.s0 + m.ky * 1e3 * v; C.line([[0, y(0)], [0.455, y(0.455)]], c, 2.4); C.text(m.name.toLowerCase(), x, y(x), c, { dy: id === 'titanium' ? 22 : -12, at: 'end' }); }
  C.dot(1 / Math.sqrt(10), METALS.steel.s0 + METALS.steel.ky * 1e3 / Math.sqrt(10)); C.text('304', 1 / Math.sqrt(10), 304, 'yellow', { dy: -10, dx: -12 });
  return C.done('Yield strength against one over the root of the grain size for steel, titanium and copper: three straight lines');
}

function griffith() {
  const [E, g, s] = [70e9, 4, 59.7e6];
  const cost = (a) => 4 * a * 1e-6 * g * 1e3; const freed = (a) => (1e3 * Math.PI * s * s * (a * 1e-6) ** 2) / E;
  const C = chart([0, 130], [-2.2, 2.4], { x: 'half the crack’s length a (µm)', y: 'energy (mJ per metre)', xt: [[0], [50], [100]], yt: [-2, -1, 0, 1, 2] });
  C.line([[0, 0], [130, 0]], 'muted', 1);
  C.line(trace(cost, 0, 130), 'blue', 2.4); C.line(trace((a) => -freed(a), 0, 117), 'red', 2.4); C.line(trace((a) => cost(a) - freed(a), 0, 130), 'yellow', 2.8);
  C.line([[50, 0], [50, cost(50) - freed(50)]], 'yellow', 1.4, '4 3'); C.dot(50, cost(50) - freed(50));
  C.text('new faces cost', 92, cost(92), 'blue', { dy: -10, at: 'end' }); C.text('stretch lets go', 72, -freed(72), 'red', { dx: -8, dy: 8, at: 'end' }); C.text('sum', 122, cost(122) - freed(122), 'yellow', { dy: -10 });
  C.text('it runs past here', 54, 0, 'yellow', { dy: 16, at: 'start' });
  return C.done('The cost of a crack’s faces goes up in a straight line and the energy let go falls as a parabola. Their sum has its top at 50 µm');
}
function toughness() {
  const C = chart([0, 20], [0, 1600], { x: 'half the crack’s length a (mm)', y: '', xt: [[0], [5], [10], [15], [20]], yt: [500, 1000, 1500] });
  for (const [id, c, x, dy] of [['steel', 'text', 1.8, -4], ['titanium', 'gold', 12, -10], ['aluminium', 'blue', 0.6, 0]]) {
    const { KIc, sy } = ALLOYS[id]; const f = (a) => Math.min(sy, KIc / Math.sqrt((Math.PI * Math.max(a, 1e-6)) / 1000));
    C.line(trace(f, 0, 20, 400), c, 2.4); C.text({ steel: '4340 steel', titanium: 'titanium alloy', aluminium: '7075 aluminum' }[id], x, id === 'aluminium' ? 40 : f(x), c, { dy, dx: id === 'steel' ? 8 : 0, at: 'start' });
  }
  C.text('pull that breaks it (MPa)', 20, 1500, 'muted', { at: 'end' });
  return C.done('The breaking pull against crack length for steel, titanium and aluminum. Each is flat at its yield strength for the shortest cracks and then falls as one over the root of the length');
}
function sn() {
  const C = chart([3, 9], [0, 750], { x: 'cycles to break', y: '', xt: [[3, '10³'], [4, '10⁴'], [5, '10⁵'], [6, '10⁶'], [7, '10⁷'], [8, '10⁸'], [9, '10⁹']], yt: [200, 400, 600] });
  const S = (id) => (x) => Math.max(SMOOTH[id].limit, SMOOTH[id].A * 10 ** (-SMOOTH[id].b * x));
  C.line(trace(S('steel'), 3, 9), 'text', 2.6); C.line(trace(S('aluminium'), 3, 9), 'blue', 2.6);
  C.text('steel', 4.3, S('steel')(4.3), 'text', { dx: 8, dy: -8, at: 'start' }); C.text('level at 350 MPa', 7.5, 350, 'text', { dy: -10 }); C.text('aluminum', 5, S('aluminium')(5), 'blue', { dy: 22 });
  C.text('amplitude (MPa)', 9, 700, 'muted', { at: 'end' });
  return C.done('Stress amplitude against cycles to break. The steel’s line falls and then goes level at 350 MPa. The aluminum’s keeps falling');
}
function growth() {
  const start = { ds: 100, a0mm: 1 }; const { N, ac } = parisClosed(start); const end = ac * 1000;
  const pts = Array.from({ length: 201 }, (_, i) => { const a = end ** (i / 200); return [cyclesTo(start, a) / 1000, a]; });
  const see = cyclesTo(start, 5) / 1000;
  const C = chart([0, 800], [0, 100], { x: 'thousand cycles', y: 'crack depth (mm)', xt: [[0], [200], [400], [600]], yt: [25, 50, 75] });
  C.area([[see, 0], [N / 1000, 0], [N / 1000, 100], [see, 100]], 'green', 0.15);
  C.line(pts, 'yellow', 2.8); C.line([[0, end], [800, end]], 'red', 1.6, '5 4'); C.dot(see, 5, 'green'); C.dot(N / 1000, end, 'red');
  C.text('it runs at 91 mm', 220, end, 'red', { dy: 16, at: 'start' }); C.text('time to find it', (see + N / 1000) / 2, 58, 'green', { dx: -8 }); C.text('277,000 cycles', (see + N / 1000) / 2, 48, 'green', { dx: -8 }); C.text('5 mm', see, 5, 'green', { dx: -8, dy: -8, at: 'end' });
  return C.done('Crack depth against cycles: almost flat for 400 thousand cycles, 5 mm at 447 thousand, then a steep climb to 91 mm at 724 thousand');
}
function stages() {
  const e = (t) => 0.5 + 0.9 * (1 - Math.exp(-t / 0.7)) + 0.28 * t + 0.0009 * Math.exp((t - 1) * 1.02);
  const C = chart([0, 9], [0, 7.4], { x: 'time', y: 'strain', xt: [], yt: [] });
  for (const x of [2, 6.4]) C.line([[x, 0], [x, 6.4]], 'muted', 1, '4 4');
  C.line([[0, 1.4], [9, 1.4 + 0.28 * 9]], 'blue', 1.4, '5 4'); C.line([[0, 0], [0, e(0)], ...trace(e, 0, 8.9)], 'yellow', 2.8); C.dot(8.9, e(8.9), 'red');
  for (const [s, x] of [['first', 1], ['steady', 4.2], ['last', 7.6]]) C.text(s, x, 5.6);
  C.text('breaks', 8.9, e(8.9), 'red', { dx: -10, dy: 2, at: 'end' }); C.text('steady rate', 4.2, 1.4 + 0.28 * 4.2, 'blue', { dy: 20 });
  return C.done('Strain against time under a steady pull: fast and slowing at first, then a straight line, then faster and faster until it breaks');
}
function trade() {
  const P = larsonMiller(1223.15, 120); const T = (x) => P / (20 + x) - 273.15;
  const C = chart([1, 5.5], [750, 1050], { x: 'life (hours)', y: '', xt: [[1, 10], [2, 100], [3, '1,000'], [4, '10,000'], [5, '100,000']], yt: [800, 900, 1000] });
  C.line(trace(T, 1, 5.5), 'red', 2.8);
  for (const [t, s] of [[950, 'the test: 120 hours at 950 °C'], [850, `${Math.round(hoursAt(P, 1123.15) / 100) / 10} thousand hours`]]) { const x = Math.log10(hoursAt(P, t + 273.15)); C.line([[1, t], [x, t], [x, 750]], 'yellow', 1.2, '4 3'); C.dot(x, t); C.text(s, x, t, 'yellow', t > 900 ? { dx: 10, dy: -8, at: 'start' } : { dx: -10, dy: 18, at: 'end' }); }
  C.text('temperature (°C)', 5.5, 1035, 'muted', { at: 'end' });
  return C.done('Temperature against life at one stress. The test point is 120 hours at 950 °C, and the same curve gives about 11 thousand hours at 850 °C');
}

function lengths() {
  const p = 0.99;
  const [count, mass] = [(i) => 100 * (1 - p) * p ** (i - 1), (i) => 100 * i * (1 - p) ** 2 * p ** (i - 1)];
  const C = chart([0, 500], [0, 1.15], { x: 'units in the chain', y: '', xt: [[0], [100], [200], [300], [400]], yt: [0.5, 1] });
  C.area([[0, 0], ...trace(mass, 1, 500), [500, 0]], 'blue', 0.15);
  C.line(trace(count, 1, 500), 'red', 2.6); C.line(trace(mass, 1, 500), 'blue', 2.6);
  for (const [x, f, c] of [[100, count, 'red'], [199, mass, 'blue']]) { C.line([[x, 0], [x, f(x)]], c, 1.4, '4 3'); C.dot(x, f(x), c); }
  C.text('share of the chains (%)', 32, count(32), 'red', { dx: 8, dy: -2, at: 'start' }); C.text('share of the mass (%)', 215, mass(215), 'blue', { dx: 6, dy: -8, at: 'start' });
  return C.done('Two curves against chain length. The share of chains falls from the start. The share of mass rises to a top at 100 units and falls slowly. Their averages are at 100 and 199 units');
}
function modulus() {
  const C = chart([0, 160], [2.6, 10], { x: 'temperature (°C)', y: '', xt: [[0], [50], [100], [150]], yt: [] });
  for (const [v, s] of [[3, '1 kPa'], [6, '1 MPa'], [9, '1 GPa']]) C.text(s, 0, v, 'muted', { dx: -4, dy: 4, at: 'end' });
  for (const [lx, c] of [[3, 'yellow'], [2, 'blue'], [1, 'red']]) C.line(trace((T) => Math.log10(stiffness(T, chainsClosed({ lx }))), 0, 160), c, 2.6);
  C.text('1000 units', 128, 6.3, 'yellow', { dy: -8 }); C.text('a rubber', 128, 6.3, 'yellow', { dy: 22 }); C.text('100 units', 84, 5.6, 'blue', { dx: -4, at: 'end' }); C.text('10 units', 24, 3.5, 'red', { at: 'start' }); C.text('a hard glass', 45, 9.75);
  return C.done('Stiffness on a log axis against temperature for three chain lengths. Each drops about a thousandfold or more. The shortest chains soften near 4 °C, the middle ones near 90 and the long ones near 99, where they stop at a rubber');
}
function viscosity() {
  const C = chart([300, 1100], [0, 24], { x: 'temperature (°C)', y: '', xt: [[400], [600], [800], [1000]], yt: [] });
  for (const [v, s] of [[5, '10⁵'], [10, '10¹⁰'], [15, '10¹⁵'], [20, '10²⁰']]) C.text(s, 300, v, 'muted', { dx: -4, dy: 4, at: 'end' });
  C.area([[300, 3], [1100, 3], [1100, 7], [300, 7]], 'gold', 0.18);
  C.line(trace(log10eta, 520, 1050), 'yellow', 2.8); C.line(trace(log10eta, 345, 520), 'yellow', 2, '5 4');
  C.dot(SODA.Ta, 12); C.dot(726, 6.6);
  C.text('a solid, for people', SODA.Ta, 12, 'yellow', { dx: 10, dy: -4, at: 'start' }); C.text('a thread sags', 726, 6.6, 'yellow', { dx: 10, dy: -10, at: 'start' }); C.text('blown and pressed', 500, 4.6, 'gold'); C.text('viscosity (Pa·s)', 1100, 22.5, 'muted', { at: 'end' });
  return C.done('Viscosity of window glass on a log axis against temperature. It climbs without a break as the glass cools, through ten to the 6.6 at 726 °C and ten to the 12 at 546 °C');
}
function angle() {
  const C = chart([0, 90], [0, 150], { x: 'angle between fibres and pull (°)', y: '', xt: [[0], [30], [60], [90]], yt: [50, 100, 150] });
  const E = (kind) => (deg) => compositeClosed({ kind, f: 0.6, deg }).E;
  C.line(trace(E('carbon'), 0, 90), 'text', 2.8); C.line(trace(E('glass'), 0, 90), 'blue', 2.8); C.dot(10, E('carbon')(10));
  C.text('carbon in epoxy', 6, 95, 'text', { dx: 6, at: 'start' }); C.text('glass', 3, 12, 'blue', { dy: 6, at: 'start' }); C.text('10° off: 63 GPa', 10, 63, 'yellow', { dx: 10, dy: 2, at: 'start' }); C.text('stiffness (GPa)', 90, 142, 'muted', { at: 'end' });
  return C.done('Stiffness against the angle of the fibres. Carbon falls from 139 GPa at 0° to 63 at 10° and 14 at 30°. Glass falls from 45. Both end near 8 GPa');
}
function evans() {
  const { Ea, ba, i0a, Ec, bc, i0c } = COUPLE; const at = galvanicClosed({ lr: 0 });
  const C = chart([-3.2, 1], [-0.5, -0.1], { x: 'current from each square metre (A)', y: '', xt: [[-3, '0.001'], [-2, '0.01'], [-1, '0.1'], [0, '1'], [1, '10']], yt: [-0.4, -0.3, -0.2] });
  const inside = (l) => l.filter(([, v]) => v > -0.5 && v < -0.1);
  C.line(inside(trace((x) => Ea + ba * (x - Math.log10(i0a)), -3.2, 1)), 'red', 2.8); C.line(inside(trace((x) => Ec - bc * (x - Math.log10(i0c)), -3.2, 1, 400)), 'blue', 2.8);
  const x = Math.log10(at.ia); C.line([[x, -0.5], [x, at.E], [-3.2, at.E]], 'yellow', 1.3, '4 3'); C.dot(x, at.E);
  C.text('steel dissolves', 1, -0.27, 'red', { dy: 10, at: 'end' }); C.text('oxygen on copper', -2.2, -0.2, 'blue', { dy: -4, at: 'start' }); C.text('0.057 A/m²', x, -0.47, 'yellow', { dx: -6, at: 'end' }); C.text('voltage (V)', 1, -0.115, 'muted', { at: 'end' });
  return C.done('Voltage against current on a log axis. The steel’s line rises and the line for oxygen on copper falls. They cross at minus 0.335 V and 0.057 A for each square metre');
}
function ashby() {
  const lg = Math.log10;
  const M = [['steel', 7.85, 205, 'text', 'end', -8, 0], ['aluminum', 2.7, 70, 'yellow', 'start', 8, 12], ['carbon in epoxy', 1.56, 139, 'green', 'middle', 0, -10], ['spruce', 0.45, 11, 'green', 'start', 6, 14], ['glass in epoxy', 2.01, 44.6, 'blue', 'start', 14, 17], ['window glass', 2.5, 70, 'blue', 'end', -8, -2], ['polystyrene', 1.05, 3, 'text', 'start', 8, 4], ['copper', 8.96, 120, 'text', 'middle', 0, 18]];
  const C = chart([lg(0.3), lg(12)], [0, 2.8], { x: 'density (g/cm³)', y: '', xt: [[lg(0.5), 0.5], [0, 1], [lg(2), 2], [lg(5), 5], [1, 10]], yt: [] });
  for (const v of [1, 10, 100]) C.text(v, lg(0.3), lg(v), 'muted', { dx: -5, dy: 4, at: 'end' });
  const through = (n) => (x) => lg(70) + n * (x - lg(2.7)); const clip = (l) => l.filter(([, v]) => v >= 0 && v <= 2.8);
  C.line(clip(trace(through(1), lg(0.3), lg(12))), 'yellow', 1.6); C.line(clip(trace(through(3), lg(0.3), lg(12), 400)), 'yellow', 1.6, '5 4');
  for (const [s, r, E, c, a, dx, dy] of M) { C.dot(lg(r), lg(E), c); C.text(s, lg(r), lg(E), c, { at: a, dx, dy }); }
  C.text('stiffness (GPa)', lg(0.32), 2.68, 'muted', { at: 'start' });
  return C.done('Stiffness against density on log axes for eight materials, with two lines through aluminum. Steel is on the shallow line. Spruce and carbon in epoxy lie well above the steep one');
}

const FILES = { 'u1-bonding.html': { well, touch, planes, bragg }, 'u2-defects.html': { gibbs, wall, soak, arrh }, 'u6-strength.html': { schmid, edge, work, anneal, petch }, 'u3-phase-diagrams.html': { tangent, eutectic, iron, ttt }, 'u4-failure.html': { griffith, toughness, sn, growth, stages, trade }, 'u5-polymers-composites-corrosion.html': { lengths, modulus, viscosity, angle, evans, ashby } };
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
