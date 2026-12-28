import { FLANGE as F } from '@flux/subjects/design/flange.js';
import { RUN, chartX } from './run.js';

/** The documents that are pictures. Each is an SVG string, drawn from the part's own dimensions. */

const inch = (x, d = 3) => x.toFixed(d).replace(/^0/, '');
const svg = (w, h, label, body) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
const text = (x, y, s, o = {}) => `<text x="${x}" y="${y}"${o.at ? ` text-anchor="${o.at}"` : ''}${o.cls ? ` class="${o.cls}"` : ''}>${s}</text>`;
const path = (d, cls = '') => `<path d="${d}"${cls ? ` class="${cls}"` : ''}/>`;
const circle = (x, y, r, cls = '') => `<circle cx="${x}" cy="${y}" r="${r}"${cls ? ` class="${cls}"` : ''}/>`;

/** What the feed system does, state by state. Each names what the picture shows. */
export const STATES = [
  ['load', 'Loaded', 'The tanks are full and cold. Every valve is shut. The helium waits behind SV-01.'],
  ['press', 'Pressurised', 'SV-01 opens. PR-01 drops the helium to 400 psi, and it pushes on both propellants.'],
  ['fire', 'Firing', 'MV-01 and MV-02 open. Oxygen runs through our joint to the engine at 5 kg/s.'],
  ['stop', 'Shut down', 'The valves shut. The oxygen left behind warms and turns to gas, so RV-01 opens by itself and lets it out.'],
];

/** The feed system, from the helium bottle to the engine. A filled valve is shut. */
export function schematic() {
  const valve = (x, y, id) => path(`M${x - 10} ${y - 12}H${x + 10}L${x - 10} ${y + 12}H${x + 10}Z`, `ink valve ${id}`);
  const check = (x, y) => path(`M${x - 10} ${y - 8}H${x + 10}L${x} ${y + 8}ZM${x - 10} ${y + 9}H${x + 10}`, 'ink paper');
  const relief = (x, y, s, id) => path(`M${x} ${y}L${x - 8} ${y - 14}H${x + 8}ZM${x} ${y}L${x + 14 * s} ${y - 8}V${y + 8}Z`, `ink valve ${id}`);
  const flow = (d, cls) => path(d, `flow ${cls}`);
  return svg(360, 650, 'Schematic. Helium passes a valve and a regulator, then pushes oxygen and methane out of their tanks, through two main valves, to the engine. The flange joint is below the oxygen tank.', [
    path('M180 70V205M90 205H270M270 205V515H205M180 182H214M270 264H298M90 205V292M90 264H62M90 390V515H155M90 488H50', 'ink'),
    flow('M180 74V92', 'he1'), flow('M180 118V205H90V292M180 205H270V292', 'he2'), flow('M90 392V442', 'ox1'), flow('M90 468V515H155', 'ox2'), flow('M270 392V442', 'me1'), flow('M270 468V515H205', 'me2'), flow('M90 264H62M50 250V212', 'vent'),
    `<rect x="158" y="14" width="44" height="58" rx="20" class="ink he"/>`,
    valve(180, 105, 'sv'), path('M190 105H198M198 98h14v14h-14z', 'ink paper'), path('M170 140H190L170 164H190Z', 'ink paper'), path('M190 142a10 10 0 0 1 0 20z', 'ink paper'),
    circle(228, 182, 14, 'ink paper'), check(90, 232), check(270, 232), relief(50, 264, 1, 'rv'), relief(310, 264, -1, 'rv2'),
    `<rect x="48" y="292" width="84" height="98" rx="26" class="ink ox"/><rect x="228" y="292" width="84" height="98" rx="26" class="ink me"/>`,
    path('M155 505H205V525H155ZM162 525H198V543L188 555L208 592H152L172 555L162 543Z', 'ink paper'),
    path('M156 594H204C200 616 188 632 180 646C172 632 160 616 156 594Z', 'flame'),
    valve(90, 455, 'mv'), valve(270, 455, 'mv'), path('M100 455h6M106 448h14v14h-14zM260 455h-6M240 448h14v14h-14z', 'ink paper'),
    circle(36, 488, 14, 'ink paper'),
    path('M74 416H106M74 423H106', 'part'),
    text(212, 38, 'Helium bottle'), text(212, 55, '4,500 psi', { cls: 'dim' }), text(220, 110, 'SV-01'), text(212, 157, 'PR-01'),
    text(228, 187, 'PT', { at: 'middle' }), text(248, 187, 'PT-01'), text(104, 237, 'CV-01'), text(256, 237, 'CV-02', { at: 'end' }),
    text(30, 284, 'RV-01', { at: 'middle' }), text(336, 284, 'RV-02', { at: 'middle' }),
    text(90, 337, 'Liquid', { at: 'middle' }), text(90, 354, 'oxygen', { at: 'middle' }), text(270, 337, 'Liquid', { at: 'middle' }), text(270, 354, 'methane', { at: 'middle' }),
    text(114, 425, 'Our joint', { cls: 'hot' }), text(36, 493, 'PT', { at: 'middle' }), text(36, 520, 'PT-02', { at: 'middle' }),
    text(126, 460, 'MV-01'), text(234, 460, 'MV-02', { at: 'end' }), text(216, 566, 'Engine'),
  ].join(''));
}

const HATCH = '<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" class="thin"/></pattern></defs>';
const badge = (n, x, y) => `<g class="badge">${circle(x, y, 10)}${text(x, y + 4.5, n, { at: 'middle' })}</g>`;

/** The drawing's front view, looking at the sealing face. */
export function frontView() {
  const s = 62;
  const [cx, cy] = [180, 172];
  const r = (d) => (d / 2) * s;
  const holes = Array.from({ length: F.bolts }, (_, k) => {
    const a = Math.PI / 2 + (k * 2 * Math.PI) / F.bolts;
    return circle(cx + r(F.boltCircle) * Math.cos(a), cy - r(F.boltCircle) * Math.sin(a), r(F.hole), 'ink');
  }).join('');
  return svg(360, 376, 'Front view of the flange, with its outside diameter, bolt circle and six holes', [
    path(`M${cx} ${cy - r(F.od) - 12}V${cy + r(F.od) + 12}M${cx - r(F.od) - 12} ${cy}H${cx + r(F.od) + 12}`, 'centre'), circle(cx, cy, r(F.boltCircle), 'centre'),
    circle(cx, cy, r(F.od), 'ink'), circle(cx, cy, r(F.groove.od), 'ink'), circle(cx, cy, r(F.groove.id), 'ink'), circle(cx, cy, r(F.bore), 'ink'), holes,
    path(`M${cx - r(F.od) * 0.74} ${cy - r(F.od) * 0.673}L52 40H12`, 'thin'), text(12, 32, `Ø${F.od.toFixed(3)} ±${inch(F.odTol)}`),
    path(`M${cx + r(F.boltCircle) * 0.5} ${cy - r(F.boltCircle) * 0.866}L300 40H348`, 'thin'), text(348, 32, `Ø${F.boltCircle.toFixed(3)} circle`, { at: 'end' }),
    path(`M${cx - r(F.boltCircle) * 0.866 - 4} ${cy + r(F.boltCircle) * 0.5 + 7}L40 324`, 'thin'),
    text(12, 340, `6× Ø${inch(F.hole)} +${inch(F.holeTol)} −.000`),
    `<g class="frame">${path('M12 350h22v20H12zM34 350h74v20H34zM108 350h22v20h-22zM130 350h22v20h-22z', 'ink')}${circle(23, 360, 5, 'ink')}${path('M15 360h16M23 352v16', 'thin')}</g>`,
    text(40, 365, `Ø${inch(F.position)} Ⓜ`), text(119, 365, 'A', { at: 'middle' }), text(141, 365, 'B', { at: 'middle' }),
    badge(1, 170, 360), badge(2, 142, 27), text(cx + 8, cy - r(F.od) - 6, 'A'), text(cx + 8, cy + r(F.od) + 14, 'A'),
  ].join(''));
}

/** The drawing's section A–A, cut through two bolt holes. */
export function sectionView() {
  const s = 72;
  const cy = 176;
  const x0 = 116;
  const X = (x) => x0 + x * s;
  const half = (g) => {
    const Y = (d) => cy - g * (d / 2) * s;
    const [h0, h1] = [F.boltCircle + F.hole, F.boltCircle - F.hole];
    const solid = `M${X(0)} ${Y(F.od)}H${X(F.thickness)}V${Y(h0)}H${X(0)}ZM${X(0)} ${Y(h1)}H${X(F.thickness)}V${Y(F.hub)}H${X(F.length)}V${Y(F.bore)}H${X(0)}V${Y(F.groove.id)}H${X(F.groove.depth)}V${Y(F.groove.od)}H${X(0)}Z`;
    return `${path(solid, 'ink cut')}${path(`M${X(0)} ${Y(h0)}V${Y(h1)}M${X(F.thickness)} ${Y(h0)}V${Y(h1)}`, 'ink')}`;
  };
  const yb = (F.bore / 2) * s;
  return svg(360, 376, 'Section through the flange, with the seal groove, the hub and the datum face', [
    HATCH, half(1), half(-1), path(`M${X(0)} ${cy - yb}V${cy + yb}M${X(F.length)} ${cy - yb}V${cy + yb}`, 'ink'), path(`M${X(0) - 16} ${cy}H${X(F.length) + 16}`, 'centre'),
    path(`M${X(0.05)} ${cy - s}L82 ${cy - 86}`, 'thin'), text(12, cy - 112, 'Seal groove'), text(12, cy - 94, `${inch(F.groove.depth)} ±${inch(F.groove.tol)}`), text(12, cy - 76, '32 finish'),
    path(`M${X(F.length) + 6} ${cy - yb}H224M${X(F.length) + 6} ${cy + yb}H224M218 ${cy - yb}V${cy + yb}`, 'thin'), text(230, cy + 5, `Ø${F.bore.toFixed(3)} ±${inch(F.boreTol)}`),
    path(`M${X(0)} 330V350M${X(F.thickness)} 330V350M${X(0)} 344H${X(F.thickness)}`, 'thin'), text(X(F.thickness) + 8, 349, `${inch(F.thickness)} ±${inch(F.thicknessTol)}`),
    path(`M${X(0)} ${cy + 100}H92M70 ${cy + 90}h22v20H70z`, 'ink'), text(81, cy + 105, 'A', { at: 'middle' }), text(12, cy + 130, `flat to .002`),
    path(`M218 ${cy-yb}l-5 -8h10zM218 ${cy-yb-8}V65h20m0 -10h22v20h-22z`, 'ink'), text(249, 70, 'B', { at: 'middle' }),
    badge(3, 22, cy - 136), badge(4, 52, cy + 100), text(X(0.5), 18, 'Section A–A', { at: 'middle' }),
  ].join(''));
}

/** The groove of serial 007, with `skim` taken off its face and the seal standing out of it. To scale: 560 units an inch both ways. */
export function groove(now, skim) {
  const s = 560;
  const [face, x] = [70, 60];
  const off = skim * s;
  const floor = face + F.found.groove * s;
  const top = face + off;
  const lift = floor - F.seal.height * s;
  const good = Math.abs(now.squeeze - (F.seal.height - F.groove.depth)) <= F.seal.squeezeTol + 1e-9;
  return svg(600, 206, `The groove is ${inch(now.groove)} deep and the seal stands ${inch(now.squeeze)} proud of the face`, [
    HATCH,
    off > 0.2 ? `<rect x="${x}" y="${face}" width="150" height="${off}" class="skim"/><rect x="350" y="${face}" width="150" height="${off}" class="skim"/>` : '',
    path(`M${x} ${top}H210V${floor}H350V${top}H500V196H${x}Z`, 'ink cut'),
    `<rect x="226" y="${lift}" width="108" height="${floor - lift}" rx="14" class="seal"/>`, text(280, floor - 32, 'Seal', { at: 'middle', cls: 'on' }),
    path(`M340 ${lift}H396M356 ${top}H396`, 'thin'), path(`M386 ${lift}V${top}`, good ? 'gap good' : 'gap bad'),
    text(400, Math.min(lift + 12, top - 12), `stands out ${inch(now.squeeze)}`, { cls: good ? 'good' : 'bad' }),
    path(`M204 ${top}H164M204 ${floor}H164M174 ${top}V${floor}`, 'thin'), text(168, (top + floor) / 2 + 5, inch(now.groove), { at: 'end' }),
    text(x, face - 12, skim > 0 ? `${inch(skim)} taken off the face` : 'The sealing face', { cls: skim > 0 ? '' : 'dim' }),
  ].join(''));
}

/** What the lathe left in the groove, with the seal pressed on it. Both finishes come from one tool at two feeds. */
export function finish({ height, feed }) {
  const [W, wide] = [560, 0.05]; // inches across
  const X = W / wide;
  const Y = 4.6e5; // heights are stretched about 40 times more than widths
  const base = 150;
  const cups = Math.ceil(wide / feed) + 1;
  const pts = [];
  for (let k = 0; k < cups; k++) for (let i = 0; i < 24; i++) { const u = i / 24 - 0.5; pts.push([(k + u + 0.5) * feed * X, base - 4 * u * u * height * Y]); }
  const line = pts.filter(([x]) => x <= W + 20).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
  const sink = 1.1e-4 * Y; // the soft seal flows this far down over the peaks
  const rest = base - height * Y + sink;
  return svg(W, 200, 'The seal pressed on the turned floor of the groove. Gas creeps through the hollows that the seal does not fill.', [
    HATCH, `<rect x="0" y="0" width="${W}" height="${rest}" class="seal"/>`,
    `<clipPath id="under"><rect x="0" y="${rest}" width="${W}" height="200"/></clipPath><rect x="0" y="${rest}" width="${W}" height="${Math.max(0, base - rest)}" class="leak"/>`,
    `<path d="M0 200V${pts[0][1]}L${line}V200Z" class="metal"/>`, text(18, 28, 'Seal', { cls: 'on' }), text(18, 186, 'Floor of the groove', { cls: 'on' }),
  ].join(''));
}

/** Pressure against time in the proof and leak test. The marker follows the picture's slider. */
export function proofChart(n) {
  const Y = (p) => 166 - (p / n.proof.psi) * 128;
  const mid = (a, b) => chartX((a + b) / 2);
  return svg(760, 192, `Pressure rises in steps to ${n.proof.psi} psi, holds, then falls to ${F.maximum} psi for the leak check`, [
    ...[0, 250, 500, 750].map((p) => path(`M56 ${Y(p)}H736`, 'rule') + text(48, Y(p) + 5, p, { at: 'end', cls: 'dim' })),
    path(`M56 ${Y(F.maximum)}H736`, 'limit'), text(mid(0, 0.3), Y(F.maximum) - 9, 'most in use', { at: 'middle', cls: 'bad' }),
    path(RUN.map(([t, p], i) => `${i ? 'L' : 'M'}${chartX(t)} ${Y(p)}`).join(''), 'run'),
    text(mid(0.51, 0.7), Y(750) - 10, 'proof', { at: 'middle', cls: 'head' }), text(mid(0.76, 0.96), Y(500) - 12, 'leak check', { at: 'middle', cls: 'head' }),
    text(mid(0, 0.16), Y(0) - 10, 'chill', { at: 'middle', cls: 'head' }), text(396, 187, 'time, not to scale', { at: 'middle', cls: 'dim' }),
    `<g id="now">${path(`M0 ${Y(750) - 3}V${Y(0)}`, 'now')}</g>`,
  ].join(''));
}
