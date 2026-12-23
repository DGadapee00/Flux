import { FLANGE as F, flangeLabs, flangeNumbers } from '@flux/subjects/design/flange.js';
import { boltedJoint } from '@flux/subjects/design/joints.js';
import { nSquared } from './grid.js';
import { frontView, groove, proofChart, rocket, schematic, sectionView } from './drawings.js';

/**
 * The ten steps. Each one says what it decides, shows the document it leaves behind, links to the
 * labs that work out its numbers, and says what goes wrong without it. Every number of the part
 * comes from packages/subjects/src/design/flange.js, which checks each one a second way.
 */

const n = flangeNumbers();
const whole = (x) => Math.round(x).toLocaleString('en-US');
const inch = (x, d = 3) => x.toFixed(d).replace(/^0/, '');
const newtons = Math.round(n.sensor.load);

const sheet = (title, meta, body, cls = '') => `<div class="sheet ${cls}"><header><b>${title}</b><span>${meta}</span></header>${body}</div>`;
const rows = (list, cls = '') => `<dl class="rows ${cls}">${list.map(([a, b, c]) => `<div><dt>${a}</dt><dd>${b}</dd>${c ? `<dd class="by">${c}</dd>` : ''}</div>`).join('')}</dl>`;
const list = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const TEX = String.raw;

/** One dimension on the inspection form: the band it may lie in, and where this part's lies. */
function band(name, want, tol, got, { oneSided = false } = {}) {
  const at = oneSided ? got / tol : (got - want) / tol;
  const bad = Math.abs(at) > 1 + 1e-9;
  const pos = oneSided ? 25 + 50 * at : 50 + 25 * at;
  const limits = oneSided ? `Ø${inch(tol)} circle` : `${want >= 1 ? want.toFixed(3) : inch(want)} ±${inch(tol)}`;
  return `<div class="band${bad ? ' out' : ''}"><span>${name}<small>${limits}</small></span><i><u style="left:${Math.min(97, Math.max(3, pos))}%"></u></i><b>${got >= 1 ? got.toFixed(3) : inch(got)}</b></div>`;
}

export const STEPS = [
  {
    id: 'require',
    name: 'Require',
    title: 'Say what it must do',
    text: `<p>A requirement is one sentence with “shall” and a number in it. Beside it goes the way it will be proved: by test, analysis, inspection or demonstration.</p>
      <p>Each line comes from the one above. The payload sets the engine, the engine sets the flow, and the flow and pressure set the flange.</p>`,
    doc: sheet('Requirements', 'SPEC-020, Rev B', rows([
      ['VEH-001', 'The vehicle shall take 300 kg to a 500 km orbit.', 'analysis, then flight'],
      ['S2-014', `Stage 2 shall feed the engine ${F.flow} kg/s of liquid oxygen at ${F.operating} psi.`, 'test'],
      ['FD-031', `The oxygen line shall work at up to ${F.maximum} psi and −297 °F.`, 'test'],
      ['FD-033', 'Each joint in the line shall leak no more than 1 × 10⁻⁴ cm³ of helium a second.', 'test'],
    ])),
    labs: [['verify', `Analysis and test can disagree. The part here is the bracket for the line’s pressure sensor, under the ${newtons} N that launch puts on it.`]],
    skip: 'Nobody can say when the part is finished.',
  },
  {
    id: 'place',
    name: 'Place',
    title: 'Agree where it begins and ends',
    text: `<p>The rocket is split into parts that one person can own. Our flange is the last piece of the feed team’s line. The engine team owns what it bolts to.</p>
      <p>Where two teams meet, both sign one sheet. Neither may change it alone. The grid below finds every such meeting, so that none is forgotten.</p>`,
    doc: `<div class="pair"><div class="figure">${rocket()}</div>${sheet('Interface: oxygen line to engine', 'ICD-007, Rev A', rows([
      ['Bolts', `${F.bolts}, ¼ inch, on a ${F.boltCircle.toFixed(3)} inch circle`],
      ['Seal', 'Feed team brings the groove and the seal. Engine team brings a flat face.'],
      ['Fluid', `Liquid oxygen, ${F.operating} psi, never over ${F.maximum}`],
      ['Push', 'The line may push on the engine with up to 150 lbf'],
      ['Sensor', 'PT-02 on the line, 0.5 to 4.5 V, read by the engine'],
    ]))}</div>`,
    wide: nSquared(),
    labs: [],
    skip: 'Both parts are made exactly right, and they do not fit.',
  },
  {
    id: 'connect',
    name: 'Connect',
    title: 'Draw how the fluid moves',
    text: `<p>This drawing is called a P&amp;ID. Where things sit on it means nothing. The symbols, the lines and the tags mean everything.</p>
      <p>Helium passes a valve and a regulator, then pushes both propellants out of their tanks. MV-01 has the same name here, in the software and in the launch procedure.</p>
      <dl class="key"><div><dt>SV, MV</dt><dd>A valve. A box beside it means electric.</dd></div><div><dt>CV</dt><dd>A check valve. It keeps oxygen and methane out of the helium.</dd></div><div><dt>RV</dt><dd>A relief valve. It opens by itself.</dd></div><div><dt>PT</dt><dd>A pressure sensor.</dd></div></dl>`,
    doc: `<div class="figure narrow">${schematic()}</div>`,
    labs: [
      ['valve', 'MV-01, half open behind a short line. How much does it still control?'],
      ['orifice', `The line is first tested with water. ${F.flow} kg/s of oxygen is ${n.flow.m3h.toFixed(1)} m³/h through this bore.`],
    ],
    skip: 'A section between two shut valves warms up, and nothing lets the pressure out.',
  },
  {
    id: 'choose',
    name: 'Choose',
    title: 'Pick a design, and write down why',
    text: `<p>Three metals could make this flange. The table keeps the reason beside the choice, for the person who asks in a year.</p>
      <p>Aluminium would save a pound. But this joint is opened many times on the test stand, and one scratch across a soft sealing face is a leak. Steel wins.</p>`,
    doc: `<div class="trade">${[
      ['316L steel', n.mass.lb, 'Yes, when clean', 'Hard. Keeps its finish.', 'Chosen', 'yes'],
      ['Aluminium', n.mass.aluminium, 'Yes, when clean', 'Soft. Scratches when opened.', 'Lighter, but leaks', ''],
      ['Titanium', n.mass.titanium, 'No. A fresh surface can catch fire.', 'Hard', 'Ruled out', 'no'],
    ].map(([name, lb, ox, face, end, cls]) => `<div class="${cls}"><h3>${name}</h3><dl><dt>Mass</dt><dd>${lb.toFixed(2)} lb</dd><dt>In liquid oxygen</dt><dd>${ox}</dd><dt>Sealing face</dt><dd>${face}</dd></dl><b>${end}</b></div>`).join('')}</div>`,
    labs: [['decision', 'The same kind of table, for a bracket. Change what matters most, and see when the winner changes.']],
    skip: 'Whoever orders the metal makes the choice.',
  },
  {
    id: 'size',
    name: 'Size',
    title: 'Find the numbers that matter',
    text: `<p>Pressure tries to push the joint apart. The first question is whether the bolts break. They do not come close.</p>
      <p>The second question sizes the joint. The plates must stay pressed together with the bolts at their loosest and the pressure at its highest. That is what keeps the seal shut.</p>`,
    doc: sheet('Stress note: the bolted joint', 'SR-0088', `<ol class="sums">
      <li><p>The pressure pushes on everything inside the seal.</p><div data-tex="${TEX`F = p\,\frac{\pi d^2}{4} = ${F.maximum} \times ${n.bolt.area.toFixed(3)} = ${whole(n.bolt.separation).replace(',', '{,}')}\ \text{lbf}`}"></div></li>
      <li><p>Six bolts share it, ${whole(n.bolt.each)} lbf each. One breaks at ${whole(n.bolt.allow)}. With a factor of ${F.ultimateFactor}, the margin is far above zero.</p><div data-tex="${TEX`\text{MS} = \frac{${whole(n.bolt.allow).replace(',', '{,}')}}{${F.ultimateFactor} \times ${n.bolt.each.toFixed(1)}} - 1 = +${n.bolt.margin.toFixed(1)}`}"></div></li>
      <li><p>Each bolt is tightened to ${whole(F.bolt.preload)} lbf. A wrench can miss by a quarter, so count on ${whole(n.joint.low)}. The bolt takes ${n.joint.share.toFixed(3)} of any pull and the plates lose the rest. At the proof pressure this much clamp is left:</p><div data-tex="${TEX`F_m = ${whole(n.joint.low).replace(',', '{,}')} - ${(1 - n.joint.share).toFixed(3)} \times ${whole(n.proof.each)} = ${whole(n.joint.clampAtProof).replace(',', '{,}')}\ \text{lbf}`}"></div></li></ol>`),
    labs: [
      ['bolted', `One of these bolts at the proof pressure. The plates would part at a pull of ${boltedJoint(flangeLabs().bolted).Psep.toFixed(1)} kN.`],
      ['lands', `The oxygen tank above the line, at the same ${F.operating} psi. How thick must its welds be?`],
    ],
    skip: 'The bolts get thicker, which was never the problem, and the joint still leaks.',
  },
  {
    id: 'draw',
    name: 'Draw',
    title: 'Say how wrong each size may be',
    text: `<p>No part is made to an exact size. The drawing says how far off each size may be. A tight limit costs money, so only what matters gets one.</p>
      <ol class="notes"><li>Each hole’s centre lies in a circle of ${inch(F.position)}, measured from A and B. The worst hole still clears its bolt by ${inch(n.hole.gapWorst)}.</li>
      <li>A loose limit. Nothing touches the outside edge.</li>
      <li>The tightest limit. The seal needs a squeeze of ${inch(n.squeeze.min)} to ${inch(n.squeeze.max)}, and the groove depth sets it.</li>
      <li>Datum A, the sealing face. Everything else is measured from it.</li></ol>`,
    doc: `${sheet('Flange, oxygen feed line', '20417-01, Rev B, inches', `<div class="views"><div>${frontView()}</div><div>${sectionView()}</div></div><p class="fine">316L stainless bar. Passivate. Clean for oxygen, then bag and tag: oil left inside can burn.</p>`)}`,
    labs: [
      ['position', 'The six holes, with a drill that scatters by .002 inch.'],
      ['stackup', 'Groove and seal together. Will the squeeze stay in range?'],
      ['allocate', 'Where to spend money on a tight limit, and where not to.'],
    ],
    skip: 'The shop makes what is on the sheet. What you left off, nobody owes you.',
  },
  {
    id: 'release',
    name: 'Release',
    title: 'Lock it, then change it in the open',
    text: `<p>Release is the moment the right people sign. The file is locked, and the shop may spend money on it.</p>
      <p>After that nobody edits it, not even its designer. A change is a new letter, with a sheet that says what changed and why.</p>`,
    doc: `<ol class="track"><li>In work<small>The designer edits freely</small></li><li>Checked<small>A second engineer hunts for mistakes</small></li><li>Signed<small>Stress, shop and quality agree</small></li><li class="on">Rev A<small>Locked. Cut metal.</small></li><li>A test leaks<small>Work on Rev A stops</small></li><li class="on">Rev B<small>The new letter replaces the old</small></li></ol>
      ${sheet('Change order', 'ECO-0142, Rev A to Rev B', rows([
      ['Problem', 'The first joint leaked when it was chilled with liquid nitrogen.'],
      ['Change', 'Seal groove finish. Was 63 microinches, now 32.'],
      ['From', 'Vehicle 003 onwards'],
      ['In stock', 'Two Rev A flanges. Refinish the groove, inspect, mark as Rev B.'],
    ]))}`,
    labs: [],
    skip: 'The shop cuts last week’s version.',
  },
  {
    id: 'make',
    name: 'Make',
    title: 'Make it, and measure every size',
    text: `<p>The traveler goes with the part. Each operation is stamped by whoever did it, and the steel’s batch number stays on it for life.</p>
      <p>Then inspection checks the metal against the drawing, size by size. Serial 007 has one size out.</p>`,
    doc: `<div class="pair even">${sheet('Traveler', 'Serial 007, heat 8K2214', `<ol class="ops"><li class="done">Issue the bar, with its mill certificate</li><li class="done">Turn the outside, bore, hub and groove</li><li class="done">Drill and ream six holes</li><li class="done">Deburr and engrave</li><li class="hold">Inspect every size<small>On hold: report 0263</small></li><li>Passivate</li><li>Clean for oxygen, double bag</li><li>Check the paperwork, move to stock</li></ol>`)}
      ${sheet('Inspection', 'Serial 007, inches', `<div class="bands">${band('Outside', F.od, F.odTol, 4.002)}${band('Bore', F.bore, F.boreTol, 1.501)}${band('Thickness', F.thickness, F.thicknessTol, F.found.thickness)}${band('Length', F.length, F.lengthTol, F.found.length)}${band('Hole place', 0, F.position, 0.006, { oneSided: true })}${band('Groove depth', F.groove.depth, F.groove.tol, F.found.groove)}</div>`)}</div>`,
    labs: [
      ['capability', 'The lathe cutting this groove while its tool wears. When does the chart catch it?'],
      ['inspection', 'The tank’s welds. Which method finds the smallest crack in metal this thick?'],
    ],
    skip: 'A batch of steel turns out bad, and nobody knows which rockets it is in.',
  },
  {
    id: 'mend',
    name: 'Mend',
    title: 'When it is wrong, write it down',
    text: `<p>The part gets a red tag and a report. Engineering and quality decide together, and there are four answers.</p>
      ${list(['<b>Rework</b> brings it fully back to the drawing.', '<b>Repair</b> makes it usable, though it never matches.', '<b>Use as is</b> needs an engineer to show it is harmless.', '<b>Scrap</b> marks it so that it can never fly.'])}`,
    doc: sheet('Nonconformance 0263', 'Serial 007, at inspection', `<div class="figure">${groove(n)}</div>${rows([
      ['Found', `The groove is ${inch(F.found.groove)} deep. The limit is ${inch(F.groove.depth + F.groove.tol)}.`],
      ['Effect', `The seal is squeezed by ${inch(n.rework.squeezeBefore)}. It needs ${inch(n.squeeze.min)}.`],
      ['Answer', `Rework. Skim ${inch(n.rework.skim)} off the sealing face. The flange is then ${inch(n.rework.thicknessAfter)} thick and ${inch(n.rework.lengthAfter)} long, both inside the drawing.`],
      ['Cause', 'A worn tool. Check it before each groove from now on.'],
    ])}`),
    labs: [['repairs', 'A weld cannot be skimmed. How much strength does each repair of the tank’s weld keep?']],
    skip: 'Someone fixes it quietly, and the next ten parts have the same fault.',
  },
  {
    id: 'prove',
    name: 'Prove',
    title: 'Test it harder than it will fly',
    text: `<p>One unit is pushed past flight to show that the design is good. It never flies. Every flight unit then gets a gentler test, to show that this copy was made right.</p>
      <p>The joint holds ${n.proof.psi} psi, then its helium leak is measured at ${F.maximum}. It leaks 2 × 10⁻⁵, a fifth of the limit.</p>`,
    doc: `<div class="figure">${proofChart(n)}</div>`,
    labs: [
      ['proof', `The tank gets a gentler proof than the joint: 1.05 times its pressure, ${whole(n.tank.proofPsi)} psi. See why.`],
      ['shake', 'A bracket as stiff as the sensor’s, on a table that shakes at one frequency. Slide it up to 200 Hz.'],
      ['random', `The same bracket in the roar of launch: ${n.sensor.rms.toFixed(1)} g rms, and the ${newtons} N of step 1.`],
      ['bridge', 'How a sensor turns strain into volts, 20 °C colder than when it was set.'],
      ['sampling', `Read ${F.sensor.sample} times a second, the bracket’s ${F.sensor.fn} Hz hum looks like ${Math.round(n.sensor.ghost)} Hz.`],
    ],
    skip: 'The first full test is the launch.',
  },
];

export const STUDENT = [
  ['Requirements', 'One page: thrust, burn time and pressures, each with how you will prove it'],
  ['Schematic', 'One sheet, with a tag for every valve and sensor'],
  ['Release and changes', 'A Git repository, a tag for each release, one issue for each change'],
  ['Traveler and inspection', 'A print of the drawing with your measurements written on it'],
  ['Design review', 'An hour with someone experienced, whose job is to find problems'],
];

export const SOURCES = [
  ['NASA Systems Engineering Handbook, 4.2', 'https://www.nasa.gov/reference/4-2-technical-requirements-definition/', 'how a requirement is written, and why it says “shall”'],
  ['NASA Systems Engineering Handbook, 5.3', 'https://www.nasa.gov/reference/5-3-product-verification/', 'the four ways to prove one, and what qualification and acceptance tests are for'],
  ['NASA Systems Engineering Handbook, 6.3', 'https://www.nasa.gov/reference/6-3-interface-management/', 'interface control documents'],
  ['Wikipedia, N2 chart', 'https://en.wikipedia.org/wiki/N2_chart', 'how the grid of step 2 is laid out and read'],
  ['NASA Systems Engineering Handbook, 6.5', 'https://www.nasa.gov/reference/6-5-configuration-management/', 'baselines, and how a released design changes'],
  ['Wikipedia, Titanium', 'https://en.wikipedia.org/wiki/Titanium', 'why a fresh titanium surface and liquid oxygen do not mix'],
];
