import { FLANGE as F } from '@flux/subjects/design/flange.js';

/** The documents that are pictures. Each is an SVG string, drawn from the part's own dimensions. */

const inch = (x, d = 3) => x.toFixed(d).replace(/^0/, '');
const svg = (w, h, label, body) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
const text = (x, y, s, o = {}) => `<text x="${x}" y="${y}"${o.at ? ` text-anchor="${o.at}"` : ''}${o.cls ? ` class="${o.cls}"` : ''}>${s}</text>`;
const path = (d, cls = '') => `<path d="${d}"${cls ? ` class="${cls}"` : ''}/>`;
const circle = (x, y, r, cls = '') => `<circle cx="${x}" cy="${y}" r="${r}"${cls ? ` class="${cls}"` : ''}/>`;

/** The feed system, from the helium bottle to the engine. */
export function schematic() {
  const valve = (x, y, cls = 'ink') => path(`M${x - 10} ${y - 12}H${x + 10}L${x - 10} ${y + 12}H${x + 10}Z`, `${cls} paper`);
  const check = (x, y) => path(`M${x - 10} ${y - 8}H${x + 10}L${x} ${y + 8}ZM${x - 10} ${y + 9}H${x + 10}`, 'ink paper');
  const relief = (x, y, s) => path(`M${x} ${y}L${x - 8} ${y - 14}H${x + 8}ZM${x} ${y}L${x + 14 * s} ${y - 8}V${y + 8}Z`, 'ink paper');
  return svg(360, 600, 'Schematic. Helium passes a valve and a regulator, then pushes oxygen and methane out of their tanks, through two main valves, to the engine. The flange joint is below the oxygen tank.', [
    path('M180 70V205M90 205H270M270 205V515H205M180 182H214M270 264H298M90 205V292M90 264H62', 'ink'),
    path('M90 390V515H155M90 488H50', 'ox'),
    `<rect x="158" y="14" width="44" height="58" rx="20" class="ink paper"/>`,
    valve(180, 105), path('M190 105H198M198 98h14v14h-14z', 'ink'), valve(180, 152), path('M190 142a10 10 0 0 1 0 20z', 'ink paper'),
    circle(228, 182, 14, 'ink paper'), check(90, 232), check(270, 232), relief(50, 264, 1), relief(310, 264, -1),
    `<rect x="48" y="292" width="84" height="98" rx="26" class="ox tank"/><rect x="228" y="292" width="84" height="98" rx="26" class="ink paper"/>`,
    valve(90, 455, 'ox'), valve(270, 455), path('M100 455h6M106 448h14v14h-14zM260 455h-6M240 448h14v14h-14z', 'ink'),
    circle(36, 488, 14, 'ox paper'),
    path('M155 505H205V525H155ZM162 525H198V543L188 555L208 592H152L172 555L162 543Z', 'ink paper'),
    path('M76 416H104M76 423H104', 'part'),
    text(212, 38, 'Helium bottle'), text(212, 55, '4,500 psi', { cls: 'dim' }), text(220, 110, 'SV-01'), text(212, 157, 'PR-01, to 400 psi'),
    text(228, 187, 'PT', { at: 'middle' }), text(248, 187, 'PT-01'), text(104, 237, 'CV-01'), text(256, 237, 'CV-02', { at: 'end' }),
    text(50, 242, 'RV-01', { at: 'middle' }), text(312, 242, 'RV-02', { at: 'middle' }),
    text(90, 337, 'Liquid', { at: 'middle' }), text(90, 354, 'oxygen', { at: 'middle' }), text(270, 337, 'Liquid', { at: 'middle' }), text(270, 354, 'methane', { at: 'middle' }),
    text(112, 425, 'Our joint', { cls: 'hot' }), text(36, 493, 'PT', { at: 'middle' }), text(36, 520, 'PT-02', { at: 'middle' }),
    text(126, 460, 'MV-01'), text(234, 460, 'MV-02', { at: 'end' }), text(216, 566, 'Engine'),
  ].join(''));
}

/** Where the part sits, as a cut through the rocket. */
export function rocket() {
  const lead = (x, y, to, s, cls) => path(`M${x} ${y}H112`, 'thin') + text(118, to, s, { cls });
  return svg(250, 400, 'A cut through a two-stage rocket. The flange is in the second stage, between the oxygen tank and the engine.', [
    path('M32 92C32 50 48 22 62 8C76 22 92 50 92 92V372H32Z', 'ink paper'),
    path('M32 92H92M32 190H92M32 352H92', 'thin'),
    `<rect x="46" y="52" width="32" height="32" class="ink"/><circle cx="62" cy="103" r="7" class="ink"/>`,
    `<rect x="38" y="114" width="44" height="24" rx="10" class="ox tank"/><rect x="38" y="142" width="44" height="20" rx="9" class="ink"/>`,
    `<rect x="38" y="200" width="48" height="84" rx="14" class="ox tank"/><rect x="38" y="290" width="48" height="56" rx="14" class="ink"/>`,
    path('M58 166h8v5l7 15H51l7-15z', 'ink paper'), path('M80 132H87V168H66', 'ox'), circle(87, 152, 5, 'dot'),
    path('M36 372h12l5 22H31zM56 372h12l5 22H51zM76 372h12l5 22H71z', 'ink paper'),
    lead(78, 68, 72, 'Payload'), lead(69, 103, 107, 'Helium'), lead(82, 126, 130, 'Oxygen tank'), lead(92, 152, 156, 'Our flange', 'hot'),
    lead(70, 180, 184, 'Engine'), lead(86, 242, 246, 'First stage'),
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
    badge(3, 22, cy - 136), badge(4, 52, cy + 100), text(X(0.5), 18, 'Section A–A', { at: 'middle' }),
  ].join(''));
}

/** The groove as found and after the skim, with the seal standing out of it. Depths are stretched. */
export function groove(n) {
  const s = 620;
  const one = (x, title, depth, cls) => {
    const face = 62;
    const top = face + depth * s;
    const stand = (F.seal.height - depth) * s;
    return [
      text(x + 80, 16, title, { at: 'middle', cls: 'head' }),
      path(`M${x} ${face}H${x + 44}V${top}H${x + 116}V${face}H${x + 160}V${face + 100}H${x}Z`, 'ink cut'),
      `<rect x="${x + 52}" y="${face - stand}" width="56" height="${F.seal.height * s}" rx="9" class="seal"/>`,
      path(`M${x + 112} ${face - stand}H${x + 134}M${x + 128} ${face - stand}V${face}`, 'thin'),
      text(x + 131, face - 20, inch(F.seal.height - depth), { at: 'middle', cls }),
      text(x + 80, face + 92, `groove ${inch(depth)}`, { at: 'middle', cls: 'on' }),
    ].join('');
  };
  return svg(360, 176, 'The groove as found leaves the seal standing out by .014 inch. After the skim it stands out by .020.', HATCH + one(6, 'As found', F.found.groove, 'bad') + one(194, 'After the skim', n.rework.grooveAfter, 'good'));
}

/** Pressure against time in the proof and leak test. */
export function proofChart(n) {
  const Y = (p) => 220 - (p / n.proof.psi) * 170;
  const run = [[44, 0], [62, 250], [90, 250], [108, 500], [136, 500], [156, 750], [234, 750], [252, 500], [306, 500], [322, 0]];
  return svg(360, 252, `Pressure rises in steps to ${n.proof.psi} psi, holds, then falls to ${F.maximum} psi for the leak check`, [
    ...[0, 250, 500, 750].map((p) => path(`M44 ${Y(p)}H350`, 'rule') + text(38, Y(p) + 4, p, { at: 'end', cls: 'dim' })),
    path(`M44 ${Y(F.maximum)}H350`, 'limit'), text(207, Y(F.maximum) + 19, 'most it sees in use', { at: 'middle', cls: 'bad' }),
    path(run.map(([x, p], i) => `${i ? 'L' : 'M'}${x} ${Y(p)}`).join(''), 'run'),
    text(195, Y(750) - 10, `proof, ${F.proofFactor}×`, { at: 'middle', cls: 'head' }), text(294, Y(500) - 10, 'leak check', { at: 'middle', cls: 'head' }),
    text(12, 14, 'psi', { cls: 'dim' }), text(197, 244, 'time, not to scale', { at: 'middle', cls: 'dim' }),
  ].join(''));
}
