import { FLANGE as F, flangeLabs, flangeNumbers, partingPsi } from '@flux/subjects/design/flange.js';
import { boltedJoint } from '@flux/subjects/design/joints.js';
import { nSquared } from './grid.js';
import { STATES, frontView, proofChart, schematic, sectionView } from './drawings.js';

/**
 * The ten steps. Each one says what it decides, shows it happening, leaves a document in the part's file, links to the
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
export function band(name, want, tol, got, { oneSided = false } = {}) {
  const at = oneSided ? got / tol : (got - want) / tol;
  const bad = Math.abs(at) > 1 + 1e-9;
  const pos = oneSided ? 25 + 50 * at : 50 + 25 * at;
  const limits = oneSided ? `Ø${inch(tol)} circle` : `${want >= 1 ? want.toFixed(3) : inch(want)} ±${inch(tol)}`;
  return `<div class="band${bad ? ' out' : ''}"><span>${name}<small>${limits}</small></span><i><u style="left:${Math.min(97, Math.max(3, pos))}%"></u></i><b>${got >= 1 ? got.toFixed(3) : inch(got)}</b></div>`;
}

/** A stamp, as inspectors and signers leave them. No names: each is a role. */
const stamp = (word, no, tone = '') => `<span class="stamp ${tone}"><b>${word}</b>${no}</span>`;
const fill = (body, o = {}) => `<div class="view${o.cls ? ` ${o.cls}` : ''}"><canvas aria-label="${o.label}" role="img"></canvas><div class="tags" aria-hidden="true"></div></div>${body ? `<div class="hand">${body}</div>` : ''}`;
const range = (id, name, min, max, step, value, ends = []) => `<label class="slide" for="${id}"><span>${name}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}">${ends.length ? `<small><i>${ends[0]}</i><i>${ends[1]}</i></small>` : ''}</label>`;

/** The traveler: number, operation, what the picture shows, and how far serial 007 has come. */
export const OPS = [
  ['10', 'bar', 'Issue the bar', 'A slice of 316L bar, 4¼ inches across. Its heat number, 8K2214, says which pour of steel it came from.', 'done'],
  ['20', 'hub', 'Turn the hub side', 'The chuck spins the bar and the tool stands still. Most of the bar becomes chips.', 'done'],
  ['30', 'face', 'Turn round, cut the groove', 'Held by the hub now. The rim is finished, the sealing face is cut flat, and a narrow blade plunges the groove.', 'done'],
  ['40', 'drill', 'Drill and ream six holes', 'All six in one set-up, so that they share one centre.', 'done'],
  ['50', 'mark', 'Deburr and engrave', 'Sharp edges come off. The part gets its number, its serial and its heat.', 'done'],
  ['60', 'probe', 'Inspect every size', 'A ruby ball touches the groove at many points. The groove is too deep, so everything stops here.', 'hold'],
  ['70', 'bath', 'Passivate', 'Acid takes loose iron off the surface, so that it does not rust.', ''],
  ['80', 'bag', 'Clean for oxygen, double bag', 'No oil, no fibres, no chips. In oxygen, dirt is fuel.', ''],
];

/** The parts of the work, and the review that ends each one. */
export const PHASES = [
  { name: 'Define', steps: 3, gate: ['Requirements review', 'Do we agree on what it must do?'] },
  { name: 'Design', steps: 4, gate: ['Critical design review', 'Is the design finished, and may we cut metal?'] },
  { name: 'Build', steps: 2, gate: ['Test readiness review', 'Is it safe to put pressure in it?'] },
  { name: 'Prove', steps: 1, gate: ['Flight readiness review', 'Is every line proved, and every problem closed?'] },
];

export const STEPS = [
  {
    id: 'require', name: 'Require', title: 'Say what it must do', state: 'A need',
    text: `<p>Nothing exists yet. There is a payload to lift, and that sets the engine. The engine sets the flow, and the flow and the pressure set the joint.</p>
      <p>Each need becomes one sentence with “shall” and a number in it. Beside it goes the way it will be proved.</p>`,
    skip: 'Nobody can say when the part is finished.',
    scene: 'service', figure: fill('', { label: 'The joint cut open. Pale blue liquid oxygen runs down through it, and the steel is white with frost.', cls: 'tall' }),
    file: ['SPEC-020', 'Requirements'],
    doc: sheet('Requirements, second stage feed system', 'SPEC-020, Rev B', rows([
      ['VEH-001', 'The vehicle shall take 300 kg to a 500 km orbit.', 'analysis, then flight'],
      ['S2-014', `Stage 2 shall feed the engine ${F.flow} kg/s of liquid oxygen at ${F.operating} psi.`, 'test'],
      ['FD-031', `The oxygen line shall work at up to ${F.maximum} psi and −297 °F.`, 'test'],
      ['FD-033', 'Each joint in the line shall leak no more than 1 × 10⁻⁴ cm³ of helium a second.', 'test'],
    ])),
    labs: [['verify', `Analysis and test can disagree. The part is the bracket for the line’s pressure sensor, under the ${newtons} N that launch puts on it.`]],
  },
  {
    id: 'place', name: 'Place', title: 'Agree where it begins and ends', state: 'A face between two teams',
    text: `<p>The rocket is split into parts that one team can own. The feed team owns the oxygen line. The engine team owns what it bolts to. Zoom in, and the line between them is one flat face.</p>
      <p>Both teams sign one sheet that describes that face. Neither may change it alone.</p>`,
    skip: 'Both parts are made exactly right, and they do not fit.',
    scene: 'place', figure: fill(`<div class="picks"><button type="button" data-zoom="0">Rocket</button><button type="button" data-zoom="0.27">Second stage</button><button type="button" data-zoom="1">The joint</button></div>${range('zoom', 'Zoom in', 0, 1, 0.002, 0)}`, { label: 'The rocket cut open from top to bottom. The slider zooms from the whole rocket, 18 metres tall, to the four inch joint.', cls: 'tall' }),
    file: ['ICD-007', 'Interface'],
    doc: `${sheet('Interface: oxygen line to engine', 'ICD-007, Rev A', `${rows([
      ['Bolts', `${F.bolts}, ¼ inch, on a ${F.boltCircle.toFixed(3)} inch circle`],
      ['Seal', 'Feed team brings the groove and the seal. Engine team brings a flat face.'],
      ['Fluid', `Liquid oxygen, ${F.operating} psi, never over ${F.maximum}`],
      ['Push', 'The line may push on the engine with up to 150 lbf'],
      ['Sensor', 'PT-02 on the line, 0.5 to 4.5 V, read by the engine'],
    ])}<div class="signs">${stamp('Feed', 'signed')}${stamp('Engine', 'signed')}</div>`)}
      ${nSquared()}`,
    labs: [],
  },
  {
    id: 'connect', name: 'Connect', title: 'Draw how the fluid moves', state: 'A line on the schematic',
    text: `<p>This drawing is called a P&amp;ID. Where things sit on it means nothing. The symbols, the lines and the tags mean everything. MV-01 has the same name here, in the software and in the launch procedure.</p>
      <dl class="key"><div><dt>SV, MV</dt><dd>A valve. A box beside it means electric. Filled in means shut.</dd></div><div><dt>PR</dt><dd>A regulator. It drops the pressure.</dd></div><div><dt>CV</dt><dd>A check valve. It keeps oxygen and methane out of the helium.</dd></div><div><dt>RV</dt><dd>A relief valve. It opens by itself.</dd></div><div><dt>PT</dt><dd>A pressure sensor.</dd></div></dl>`,
    skip: 'A section between two shut valves warms up, and nothing lets the pressure out.',
    figure: `<div class="sheet pid" data-state="fire"><header><b>Second stage feed system</b><span>P&amp;ID-020, Rev C</span></header><div class="run">${schematic()}<div class="states" role="group" aria-label="What the system is doing">${STATES.map(([id, name, what]) => `<button type="button" data-set="${id}" aria-pressed="${id === 'fire'}"><b>${name}</b><span>${what}</span></button>`).join('')}</div></div></div>`,
    file: ['P&amp;ID-020', 'Schematic'],
    labs: [
      ['valve', 'MV-01, half open behind a short line. How much does it still control?'],
      ['orifice', `The line is first tested with water. ${F.flow} kg/s of oxygen is ${n.flow.m3h.toFixed(1)} m³/h through this bore.`],
    ],
  },
  {
    id: 'choose', name: 'Choose', title: 'Pick a design, and write down why', state: 'A concept, in steel',
    text: `<p>Three metals could make this flange. The study keeps the reason beside the choice, for the person who asks in a year.</p>
      <p>Aluminium would save a pound. But this joint is opened many times on the test stand, and one scratch across a soft sealing face is a leak. Steel wins.</p>`,
    skip: 'Whoever orders the metal makes the choice.',
    scene: 'metals', figure: fill('', { label: 'Three flanges side by side, in steel, aluminium and titanium', cls: 'low' }),
    file: ['TS-011', 'Trade study'],
    doc: sheet('Trade study: flange material', 'TS-011', `<div class="trade">${[
      ['316L steel', n.mass.lb, 'Yes, when clean', 'Hard. Keeps its finish.', 'Chosen', 'yes'],
      ['Aluminium', n.mass.aluminium, 'Yes, when clean', 'Soft. Scratches when opened.', 'Lighter, but leaks', ''],
      ['Titanium', n.mass.titanium, 'No. A fresh surface can catch fire.', 'Hard', 'Ruled out', 'no'],
    ].map(([name, lb, ox, face, end, cls]) => `<div class="${cls}"><h3>${name}</h3><dl><dt>Mass</dt><dd>${lb.toFixed(2)} lb</dd><dt>In liquid oxygen</dt><dd>${ox}</dd><dt>Sealing face</dt><dd>${face}</dd></dl><b>${end}</b></div>`).join('')}</div>`),
    labs: [['decision', 'The same kind of study, for a bracket. Change what matters most, and see when the winner changes.']],
  },
  {
    id: 'size', name: 'Size', title: 'Find the numbers that matter', state: 'Sized',
    text: `<p>Pressure tries to push the joint apart. The bolts are nowhere near breaking. The question that sizes the joint is whether the plates stay pressed together, because that is what keeps the seal shut.</p>
      <p>Turn the pressure up. The clamp on the plates drains away, and at ${whole(partingPsi())} psi they let go.</p>`,
    skip: 'The bolts get thicker, which was never the problem, and the joint still leaks.',
    scene: 'size', figure: fill(`${range('psi', 'Pressure in the line', 0, 3000, 10, F.maximum)}<output class="reads" for="psi"></output>`, { label: 'The joint cut open. Blue arrows pull the plates apart and green arrows press them together.' }),
    file: ['SR-0088', 'Stress note'],
    doc: sheet('Stress note: the bolted joint', 'SR-0088', `<ol class="sums">
      <li><p>The pressure pushes on everything inside the seal.</p><div data-tex="${TEX`F = p\,\frac{\pi d^2}{4} = ${F.maximum} \times ${n.bolt.area.toFixed(3)} = ${whole(n.bolt.separation).replace(',', '{,}')}\ \text{lbf}`}"></div></li>
      <li><p>Six bolts share it, ${whole(n.bolt.each)} lbf each. One breaks at ${whole(n.bolt.allow)}. With a factor of ${F.ultimateFactor}, the margin of safety is far above zero.</p><div data-tex="${TEX`\text{MS} = \frac{${whole(n.bolt.allow).replace(',', '{,}')}}{${F.ultimateFactor} \times ${n.bolt.each.toFixed(1)}} - 1 = +${n.bolt.margin.toFixed(1)}`}"></div></li>
      <li><p>Each bolt is tightened to ${whole(F.bolt.preload)} lbf. A wrench can miss by a quarter, so count on ${whole(n.joint.low)}. The bolt takes ${n.joint.share.toFixed(3)} of any pull and the plates lose the rest. At the proof pressure this much clamp is left:</p><div data-tex="${TEX`F_m = ${whole(n.joint.low).replace(',', '{,}')} - ${(1 - n.joint.share).toFixed(3)} \times ${whole(n.proof.each)} = ${whole(n.joint.clampAtProof).replace(',', '{,}')}\ \text{lbf}`}"></div></li></ol>`),
    labs: [
      ['bolted', `One of these bolts at the proof pressure. The plates would part at a pull of ${boltedJoint(flangeLabs().bolted).Psep.toFixed(1)} kN.`],
      ['lands', `The oxygen tank above the line, at the same ${F.operating} psi. How thick must its welds be?`],
    ],
  },
  {
    id: 'draw', name: 'Draw', title: 'Say how wrong each size may be', state: 'Rev B, in work',
    text: `<p>No part is made to an exact size. The drawing says how far off each one may be. A tight limit costs money, so only what matters gets one.</p>
      <ol class="notes"><li>At the smallest permitted hole size, each hole axis must stay in a cylindrical zone of ${inch(F.position)}, measured from face A and bore axis B. The circled M allows extra position tolerance equal to the increase in hole diameter. The worst hole still clears its bolt by ${inch(n.hole.gapWorst)}.</li>
      <li>A loose limit. Nothing touches the outside edge.</li>
      <li>The tightest limit. The seal needs a squeeze of ${inch(n.squeeze.min)} to ${inch(n.squeeze.max)}, and the groove depth sets it.</li>
      <li>Datum A, the sealing face. Everything else is measured from it.</li></ol>`,
    skip: 'The shop makes what is on the sheet. What you left off, nobody owes you.',
    figure: `<div class="sheet blueprint"><div class="views"><div>${frontView()}</div><div>${sectionView()}</div></div>
      <div class="block"><ol><li>Material: 316L stainless steel bar, with mill certificate.</li><li>Break sharp edges .005 to .015.</li><li>Passivate after machining.</li><li>Clean for oxygen, then double bag and tag. Oil left inside can burn.</li><li>Engrave part number, revision, serial and heat where shown.</li></ol>
      <dl><div><dt>Title</dt><dd>Flange, oxygen feed line</dd></div><div><dt>Part</dt><dd>20417-01</dd></div><div><dt>Rev</dt><dd>B</dd></div><div><dt>Unless noted</dt><dd>Inches. .XXX ±.010</dd></div><div><dt>Finish</dt><dd>63</dd></div><div><dt>Sheet</dt><dd>1 of 1</dd></div></dl></div></div>`,
    file: ['20417-01', 'Drawing'],
    labs: [
      ['position', 'The six holes, with a drill that scatters by .002 inch.'],
      ['stackup', 'Groove and seal together. Will the squeeze stay in range?'],
      ['allocate', 'Where to spend money on a tight limit, and where not to.'],
    ],
  },
  {
    id: 'release', name: 'Release', title: 'Lock it, then change it in the open', state: 'Rev B, released',
    text: `<p>Release is the moment the right people sign. The file is locked, and the shop may spend money on it. After that nobody edits it, not even its designer.</p>
      <p>Rev A was released, made, chilled with liquid nitrogen, and it leaked. The groove’s floor was too rough for the seal to fill. The fix is a slower cut, and it needs a new letter.</p>`,
    skip: 'The shop cuts last week’s version.',
    figure: `<div class="plain" id="rev"><div class="picks" role="group" aria-label="Revision"><button type="button" data-rev="63" aria-pressed="true">Rev A</button><button type="button" data-rev="32" aria-pressed="false">Rev B</button></div><div class="art"></div><p class="fine" aria-live="polite"></p></div>
      <ol class="track"><li>In work<small>The designer edits freely</small></li><li>Checked<small>A second engineer hunts for mistakes</small></li><li>Signed<small>Stress, shop and quality agree</small></li><li class="on">Rev A<small>Locked. Cut metal.</small></li><li class="off">It leaks<small>Work on Rev A stops</small></li><li class="on">Rev B<small>The new letter replaces the old</small></li></ol>`,
    file: ['ECO-0142', 'Change order'],
    doc: sheet('Change order', 'ECO-0142, Rev A to Rev B', `${rows([
      ['Problem', 'The first joint leaked when it was chilled with liquid nitrogen.'],
      ['Change', 'Seal groove finish. Was 63 microinches, now 32.'],
      ['From', 'Vehicle 003 onwards'],
      ['In stock', 'Two Rev A flanges. Refinish the groove, inspect, mark as Rev B.'],
    ])}<div class="signs">${stamp('Design', 'approved')}${stamp('Stress', 'approved')}${stamp('Shop', 'approved')}${stamp('Quality', 'approved')}</div>`),
    labs: [],
  },
  {
    id: 'make', name: 'Make', title: 'Make it, and measure every size', state: 'Serial 007, in the shop',
    text: `<p>The traveler goes with the part from bench to bench. Whoever does an operation stamps it, and the steel’s heat number stays on it for life. Choose an operation to watch it.</p>
      <p>Then inspection checks the metal against the drawing, size by size. Serial 007 has one size out.</p>`,
    skip: 'A batch of steel turns out bad, and nobody knows which rockets it is in.',
    scene: 'shop', figure: `<div class="floor">${fill('<output class="say"></output>', { label: 'The part in a lathe, as the chosen operation cuts it' })}
      ${sheet('Traveler', '20417-01 B, serial 007', `<ol class="ops">${OPS.map(([no, op, name, what, state]) => `<li><button type="button" data-op="${op}" data-say="${what}" aria-pressed="${op === 'hub'}"><i>${no}</i><b>${name}</b>${state === 'done' ? '<u class="ok">OK</u>' : state === 'hold' ? '<u class="no">Hold</u>' : '<u></u>'}</button></li>`).join('')}</ol>`)}</div>`,
    file: ['T-0007', 'Traveler'],
    doc: sheet('Inspection report', 'Operation 60, serial 007, inches', `<div class="bands">${band('Outside', F.od, F.odTol, 4.002)}${band('Bore', F.bore, F.boreTol, 1.501)}${band('Thickness', F.thickness, F.thicknessTol, F.found.thickness)}${band('Length', F.length, F.lengthTol, F.found.length)}${band('Hole place', 0, F.position, 0.006, { oneSided: true })}${band('Groove depth', F.groove.depth, F.groove.tol, F.found.groove)}</div><div class="signs">${stamp('Rejected', 'see NCR-0263', 'red')}</div>`),
    labs: [
      ['capability', 'The lathe cutting this groove while its tool wears. When does the chart catch it?'],
      ['inspection', 'The tank’s welds. Which method finds the smallest crack in metal this thick?'],
    ],
  },
  {
    id: 'mend', name: 'Mend', title: 'When it is wrong, write it down', state: 'Serial 007, on hold', bad: true,
    text: `<p>The part gets a red tag and a report. The groove is too deep, so the seal does not stand out enough to be squeezed. You cannot put metal back. But you can take the face down to meet it.</p>
      ${list(['<b>Rework</b> brings it fully back to the drawing.', '<b>Repair</b> makes it usable, though it never matches.', '<b>Use as is</b> needs an engineer to show it is harmless.', '<b>Scrap</b> marks it so that it can never fly.'])}`,
    skip: 'Someone fixes it quietly, and the next ten parts have the same fault.',
    figure: `<div class="plain" id="skim"><div class="art"></div><div class="hand">${range('off', 'Take this much off the face', 0, 0.014, 0.001, 0)}<output class="say" for="off"></output></div><div class="bands"></div></div>`,
    file: ['NCR-0263', 'Nonconformance'],
    doc: sheet('Nonconformance report', 'NCR-0263, serial 007', `${rows([
      ['Found', `The groove is ${inch(F.found.groove)} deep. The limit is ${inch(F.groove.depth + F.groove.tol)}.`],
      ['Effect', `The seal is squeezed by ${inch(n.rework.squeezeBefore)}. It needs ${inch(n.squeeze.min)}.`],
      ['Answer', `Rework. Skim ${inch(n.rework.skim)} off the sealing face. The flange is then ${inch(n.rework.thicknessAfter)} thick and ${inch(n.rework.lengthAfter)} long, both inside the drawing.`],
      ['Cause', 'A worn tool. Check it before each groove from now on.'],
    ])}<div class="signs">${stamp('Design', 'approved')}${stamp('Quality', 'closed')}</div>`, 'redtag'),
    labs: [['repairs', 'A weld cannot be skimmed. How much strength does each repair of the tank’s weld keep?']],
  },
  {
    id: 'prove', name: 'Prove', title: 'Test it harder than it will fly', state: 'Serial 007, accepted', good: true,
    text: `<p>One unit is pushed past flight to show that the design is good. It never flies. Every flight unit then gets a gentler test, to show that this copy was made right.</p>
      <p>Serial 007 is chilled, taken to ${n.proof.psi} psi, then sniffed for helium at ${F.maximum}. It leaks 2 × 10⁻⁵, a fifth of what FD-033 allows. The first sentence is proved.</p>`,
    skip: 'The first full test is the launch.',
    scene: 'test', figure: fill(`<div class="chart">${proofChart(n)}</div>${range('time', 'Time', 0, 1, 0.002, 0.6)}<button type="button">Run the test</button><output class="say" for="time"></output>`, { label: 'The joint on a test stand, white with frost, with a pressure gauge beside it', cls: 'mid' }),
    file: ['TR-0311', 'Test report'],
    labs: [
      ['proof', `The tank gets a gentler proof than the joint: 1.05 times its pressure, ${whole(n.tank.proofPsi)} psi. See why.`],
      ['shake', 'A bracket as stiff as the sensor’s, on a table that shakes at one frequency. Slide it up to 200 Hz.'],
      ['random', `The same bracket in the roar of launch: ${n.sensor.rms.toFixed(1)} g rms, and the ${newtons} N of step 1.`],
      ['bridge', 'How a sensor turns strain into volts, 20 °C colder than when it was set.'],
      ['sampling', `Read ${F.sensor.sample} times a second, the bracket’s ${F.sensor.fn} Hz hum looks like ${Math.round(n.sensor.ghost)} Hz.`],
    ],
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
  ['NASA Systems Engineering Handbook, 3.0', 'https://www.nasa.gov/reference/3-0-nasa-program-project-life-cycle/', 'the reviews between the parts of the work, and why the critical one comes before metal is cut'],
  ['NASA Systems Engineering Handbook, 4.2', 'https://www.nasa.gov/reference/4-2-technical-requirements-definition/', 'how a requirement is written, and why it says “shall”'],
  ['NASA Systems Engineering Handbook, 5.3', 'https://www.nasa.gov/reference/5-3-product-verification/', 'the four ways to prove one, and what qualification and acceptance tests are for'],
  ['NASA Systems Engineering Handbook, 6.3', 'https://www.nasa.gov/reference/6-3-interface-management/', 'interface control documents'],
  ['Wikipedia, N2 chart', 'https://en.wikipedia.org/wiki/N2_chart', 'how the grid of step 2 is laid out and read'],
  ['NASA Systems Engineering Handbook, 6.5', 'https://www.nasa.gov/reference/6-5-configuration-management/', 'baselines, and how a released design changes'],
  ['Wikipedia, Titanium', 'https://en.wikipedia.org/wiki/Titanium', 'why a fresh titanium surface and liquid oxygen do not mix'],
];
