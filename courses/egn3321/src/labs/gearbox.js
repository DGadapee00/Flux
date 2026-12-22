/**
 * Shows that wheels which touch share a speed at the touch, and wheels on one shaft share a turning rate. Turn any
 * wheel and the rest follow. Two wheels can be joined by a belt, a crossed belt, teeth on the outside or a ring
 * gear. A compound train multiplies its stages, an idler cancels, and a road bike does both rules at once: the
 * chain is a belt with teeth, and the cog and the wheel are one shaft.
 *
 * compute() uses radii and tooth counts. verify() follows the touching points: ω × r on one wheel must match the
 * other, and a bike's chain is averaged round each sprocket's polygon.
 */
import { CHAIN_PITCH, chordalChainSpeed, drive, pitchRadius, tyreDiameter } from '@flux/subjects/mechanics/drivetrain.js';
import { rollContact } from '@flux/subjects/mechanics/rigid2d.js';
import { beltLoop, trainOf } from '@flux/subjects/mechanics/rigid-runs.js';
import { clock } from '@flux/shells/scene/clock.js';
import { signed } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { defineScene, term, total } from '../scene/lab.js';
import { WHITE, take } from '@flux/shells/scene/parts.js';
import { createLines, v3 } from '@flux/shells/scene/bodies.js';
import { solidGear } from '../scene/gears.js';
import { fig } from '../ui/format.js';

const { PI, abs, atan2, ceil, cos, hypot, max, min, round, sin } = Math;
const RPM = PI / 30;
const TURN = 2 * PI;
export const CASSETTE = [11, 12, 13, 14, 15, 17, 19, 21, 23, 25, 28];
const RINGS = [34, 50];
const STAY = 0.41;
const pair = { kind: 'pair', contact: 'belt', unit: 'm', r1: 0.15, r2: 0.3, w1: 20, a1: 0, t: 0 };
const train = { kind: 'train', N1: 20, N2: 60, N3: 25, N4: 50, rpm: 30000, m: 2, idler: false, t: 0 };
// asks: a slider that is itself the answer to a problem.
const bike = { kind: 'bike', cadence: 90, Nf: 34, Nr: 17, width: 25, crank: 172.5, t: 0, asks: '' };
const scenarios = [
  { id: 'belt', short: 'A belt', name: 'Two pulleys on a belt', ...pair },
  { id: 'pair', short: 'Two gears', name: 'Two gears in mesh', ...pair, contact: 'external', r1: 0.1, r2: 0.25, w1: 8 },
  { id: 'ring', short: 'A ring gear', name: 'A pinion inside a ring gear', ...pair, contact: 'internal', r1: 0.1, r2: 0.25, w1: 8 },
  { id: 'reduction', short: 'Two stages', name: 'A two-stage reduction from a fast motor', ...train },
  { id: 'step-up', short: 'Stepping up', name: 'The same first stage, then one that speeds up', ...train, N3: 40, N4: 20 },
  { id: 'idler', short: 'An idler', name: 'A gear between two others', ...train, N2: 40, idler: true },
  { id: 'cruise', short: 'A road bike', name: 'A road bike in 34/17 at 90 rpm', ...bike },
];
const nearest = (list, v) => list.reduce((a, b) => (abs(b - v) < abs(a - v) ? b : a));
// Two wheels meet by a 'belt', a 'crossed' belt, 'external' teeth, or 'internal' ones: a ring gear.
const reverses = (s) => s.contact === 'external' || s.contact === 'crossed';
const specOf = (s) => ({ cadence: s.cadence, Nf: s.Nf, Nr: s.Nr, D: tyreDiameter(0.622, s.width / 1000), crank: s.crank / 1000 });

/** The turning rate of the wheel that drives, rad/s, and of the slowest wheel for each turn of it. */
const driver = (s) => (s.kind === 'pair' ? s.w1 : s.kind === 'train' ? s.rpm * RPM : s.cadence * RPM);
function laps(s) {
  const k = s.kind === 'pair' ? s.r2 / s.r1 : s.kind === 'train' ? abs(trainOf(s).ratio) : 1;
  return min(8, max(1, k));
}
const end = (s) => (laps(s) * TURN) / max(1e-9, driver(s));
const time = clock({ end });
const pace = (s) => { s.run.speed = end(s) / min(14, max(s.kind === 'bike' ? 6 : 5, 2.6 * laps(s))); };

/** The wheels of a pair or a train, in metres: centre, pitch radius, teeth, rate for each turn of the first, and depth. */
function wheelsOf(s) {
  if (s.kind === 'pair') {
    const { ratio } = rollContact(s.r1, 1, s.r2, { external: reverses(s) });
    const teeth = (r) => round(r / 0.005 / (s.unit === 'ft' ? 10 : 1));
    const belt = s.contact === 'belt' || s.contact === 'crossed';
    const d = belt ? 1.35 * (s.r1 + s.r2) + 0.4 * max(s.r1, s.r2) : s.contact === 'internal' ? s.r1 - s.r2 : s.r1 + s.r2;
    return [{ at: [0, 0], r: s.r1, n: belt ? 0 : teeth(s.r1), k: 1, z: 0.1, from: 0 }, { at: [d, 0], r: s.r2, n: belt ? 0 : teeth(s.r2), k: ratio, z: 0.1, from: 0, ring: s.contact === 'internal' }];
  }
  const t = trainOf(s);
  const O2 = [t.r1 + t.r2, 0];
  const d = (s.idler ? t.r2 : t.r3) + t.r4;
  const a = -50 * (PI / 180);
  const O4 = [O2[0] + d * cos(a), O2[1] + d * sin(a)];
  const [k2, k4] = [t.w2 / s.rpm, t.w4 / s.rpm];
  const front = s.idler ? 0 : 0.32;
  return [{ at: [0, 0], r: t.r1, n: s.N1, k: 1, z: 0, from: 0 }, { at: O2, r: t.r2, n: s.N2, k: k2, z: 0, from: 0 }, ...(s.idler ? [] : [{ at: O2, r: t.r3, n: s.N3, k: k2, z: front, shaft: 1 }]), { at: O4, r: t.r4, n: s.N4, k: k4, z: front, from: s.idler ? 1 : 2 }];
}
/** Each wheel's angle when the first has turned by `th`, set so that a tooth always meets a gap. */
function anglesOf(ws, th) {
  const out = [];
  ws.forEach((w, i) => {
    if (i === 0) { out.push(th); return; }
    if (w.shaft !== undefined) { out.push(out[w.shaft]); return; }
    const p = ws[w.from];
    const start = out[w.from] - p.k * th;
    if (!w.n) { out.push(w.k * th); return; }
    // At th = 0 the parent's tooth nearest the line of centres sits off it by `off`; the child's gap goes there.
    const b = atan2(w.at[1] - p.at[1], w.at[0] - p.at[0]) + (w.ring ? PI : 0);
    const off = (start - b) * p.n;
    out.push(w.ring ? b + off / w.n + w.k * th : b + PI + PI / w.n - off / w.n + w.k * th);
  });
  return out;
}
function build(ctx) {
  const stage = createStage(ctx);
  const lines = (color, width, opacity, answer = false, most = 400) => createLines(stage, { color, width, opacity, answer, most });
  const dot = (r, color, answer = false) => { const o = stage.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color })), answer); o.renderOrder = 8; return o; };
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const knobs = [0, 1, 2, 3].map((i) => dot(i ? 0.09 : 0.13, i ? M.white : M.yellow));
  const spokes = stage.add(new THREE.Group());
  spokes.add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 12, 110), iron()), ...Array.from({ length: 7 }, (_, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(2, 0.006, 0.006), steel()); b.rotation.z = (i * PI) / 7; return b; }));
  return {
    stage, knobs, spokes, gears: [0, 1, 2, 3].map(() => stage.add(new THREE.Mesh(new THREE.BufferGeometry(), steel()))), hubs: [0, 1, 2, 3].map(() => dot(0.09, 0x3b3a3c)),
    holds: knobs.map((o) => grip(o, 0.48)), links: lines(M.white, 3.2, 0.9), belt: lines(M.white, 1.6, 0.35), arm: lines(M.yellow, 5, 0.9), road: lines(M.white, 2.4, 0.7), dash: lines(M.white, 2.4, 0.5), frame: lines(0x8b8783, 3, 0.55),
    v: [stage.force(M.white, WHITE, 8), stage.force(M.white, WHITE, 8)],
    tags: { names: [0, 1, 2, 3].map(() => tag(7, { given: true })), rates: [0, 1, 2, 3].map((i) => tag(6 + (i === 3), { answer: true, color: i ? CSS.blue : CSS.yellow })), hint: stage.tag('Turn any wheel', { cls: 'hint', rank: 10 }), first: tag(8, { given: true, color: CSS.yellow }) },
    offered: true, key: '',
  };
}
/** Nothing to draw. */
const GONE = [];
const speedOf = (s, v) => `${fig(v)} ${s.unit === 'ft' ? 'ft/s' : 'm/s'}`;

export default defineScene({
  id: 'gearbox', exam: 'u5', title: 'Gears', hint: 'Turn any wheel by its dot.', gapLimit: 1e-5, scenarios,
  scene: {
    views: { side: { label: 'Gears', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 4.6, h: 3.1 } },
    hand: {
      parts: (h) => h.holds.map((g, k) => ({ grip: g, track: (o) => ({ points: o.ways[k], i: o.now }) })),
      down(s, h) { take(s, h); },
      move(s, h, i) { s.t = (i / (h.ways[0].length - 1)) * end(s); },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['w1', 'The driver turns at (rad/s)', [1, 40, 1], CSS.yellow], ['r1', 'Driver’s radius', [0.05, 0.4, 0.05]], ['r2', 'Driven radius', [0.05, 0.8, 0.05]], ['a1', 'The driver speeds up at (rad/s²)', [0, 8, 0.5]],
    ['rpm', 'The motor turns at (rpm)', [500, 40000, 500], CSS.yellow], ['N1', 'Teeth on 1', [12, 60, 1]], ['N2', 'Teeth on 2', [12, 80, 1]], ['N3', 'Teeth on 3', [12, 60, 1]], ['N4', 'Teeth on 4', [12, 80, 1]], ['m', 'Tooth size, module (mm)', [1, 6, 0.5]],
    ['cadence', 'Pedalling at (rpm)', [40, 120, 1], CSS.yellow], ['Nf', 'Front ring: 34 or 50 teeth', [34, 50, 16]], ['Nr', 'Rear cog (teeth)', [11, 28, 1]], ['width', 'Tyre width (mm)', [23, 32, 1]],
  ],
  set(s, key, v) { s[key] = key === 'Nf' ? nearest(RINGS, v) : key === 'Nr' ? nearest(CASSETTE, v) : v; if (s.contact === 'internal' && s.r2 < s.r1 + 0.05) s.r2 = round((s.r1 + 0.05) * 100) / 100; s.t = min(s.t, end(s)); },
  hidden: (s, key) => key === s.asks || !{ pair: ['w1', 'r1', 'r2'], train: ['rpm', 'N1', 'N2', ...(s.idler ? [] : ['N3']), 'N4', 'm'], bike: ['cadence', 'Nf', 'Nr', 'width'] }[s.kind].includes(key),
  note: 'Slowed down so that you can follow it. White arrows are the speed where two wheels touch.',
  ...time,
  pace,
  sweep: () => ({ key: 't', lo: 0, hi: 1 }),
  compute(s) {
    const T = end(s);
    const t = min(max(s.t, 0), T);
    const out = { t, tEnd: T, turns: (driver(s) * t) / TURN };
    if (s.kind === 'pair') { const c = rollContact(s.r1, s.w1, s.r2, { external: reverses(s) }); return { ...out, w2: c.omega2, a2: c.ratio * s.a1, v: c.speed, ratio: abs(c.ratio) }; }
    if (s.kind === 'train') return { ...out, ...trainOf(s) };
    const d = drive(specOf(s));
    return { ...out, ...d, D: specOf(s).D, rf: pitchRadius(s.Nf), rr: pitchRadius(s.Nr), surge: 1 - cos(PI / s.Nr) };
  },
  verify(s, c) {
    if (s.kind === 'bike') return max(abs(chordalChainSpeed(s.Nf, c.wCrank) - c.chain), abs(chordalChainSpeed(s.Nr, c.wWheel) - c.chain), abs((c.wWheel * c.D) / 2 - c.v)) / c.chain;
    // At each touch the two wheels' points must move alike; and the drawn angles must keep a tooth in a gap.
    const ws = wheelsOf(s);
    const w0 = driver(s);
    const rate = s.kind === 'pair' ? [s.w1, c.w2] : s.idler ? [c.w1, c.w2, c.w4].map((x) => x * RPM) : [c.w1, c.w2, c.w3, c.w4].map((x) => x * RPM);
    let gap = 0;
    ws.forEach((w, i) => {
      gap = max(gap, abs(rate[i] - w.k * w0) / w0);
      if (!i || w.shaft !== undefined) return;
      const p = ws[w.from];
      const belt = s.contact === 'belt' || s.contact === 'crossed';
      if (s.kind === 'pair' && belt) { gap = max(gap, abs(abs(rate[i]) * w.r - abs(rate[0]) * p.r) / (w0 * p.r)); return; }
      const [dx, dy] = [w.at[0] - p.at[0], w.at[1] - p.at[1]];
      const L = hypot(dx, dy) * (w.ring ? -1 : 1);
      const P = [p.at[0] + (p.r * dx) / L, p.at[1] + (p.r * dy) / L];
      const v = (q, O) => [-q * (P[1] - O[1]), q * (P[0] - O[0])];
      const [a, b] = [v(rate[w.from], p.at), v(rate[i], w.at)];
      gap = max(gap, hypot(a[0] - b[0], a[1] - b[1]) / (hypot(...a) + 1e-12));
    });
    return gap;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const t = ctx.blind ? 0 : c.t;
    const th = driver(s) * t;
    const all = laps(s) * TURN;
    const n = ceil(120 * laps(s));
    h.now = round((t / c.tEnd) * n);
    h.v.forEach((o) => o.hide());
    for (const o of [...h.gears, ...h.hubs, ...h.knobs]) o.visible = false;
    h.spokes.visible = false;
    for (const o of [...tags.names, ...tags.rates]) stage.show(o, false);
    stage.show(tags.first, ctx.blind && !s.asks);
    const say = (o, text, x, y) => { stage.say(o, text); o.position.set(x, y, 0.5); stage.show(o, true); };
    const steps = Array.from({ length: n + 1 }, (_, i) => (i / n) * all);
    if (s.kind === 'bike') drawBike(s, c, h, { stage, tags, th, steps, say }); else drawWheels(s, c, h, { stage, tags, th, steps, say });
    h.holds.forEach((g, i) => { g.visible = !ctx.blind && h.knobs[i].visible; });
    tags.hint.position.set(0, s.kind === 'bike' ? 2.95 : 2.8, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law: (s) => (s.kind === 'pair' ? [String.raw`r_1\omega_1=r_2\omega_2`, String.raw`r_1\alpha_1=r_2\alpha_2`] : s.kind === 'train' ? [String.raw`N_1\omega_1=N_2\omega_2`, s.idler ? String.raw`\dfrac{\omega_4}{\omega_1}=\dfrac{N_1}{N_4}` : String.raw`\dfrac{\omega_4}{\omega_1}=\dfrac{N_1}{N_2}\cdot\dfrac{N_3}{N_4}`] : [String.raw`n_w=\dfrac{N_f}{N_r}\,n_c`, String.raw`v=\pi D\,n_w`]),
  liveRows(s, c) {
    const way = (w) => (w > 0 ? 'counterclockwise' : 'clockwise');
    if (s.kind === 'pair') return term('driver', `${fig(s.w1)} rad/s`, CSS.yellow) + term(s.contact === 'belt' || s.contact === 'crossed' ? 'belt' : 'teeth', speedOf(s, c.v)) + term('driven', `${fig(abs(c.w2))} rad/s`, CSS.blue) + total('it turns', way(c.w2));
    if (s.kind === 'train') return term('gear 1', `${fig(c.w1)} rpm`, CSS.yellow) + term('teeth of 1 and 2', `${fig(c.v12)} m/s`) + term(s.idler ? 'gear 2' : 'gears 2 and 3', `${fig(abs(c.w2))} rpm`, CSS.blue) + term(s.idler ? 'teeth of 2 and 4' : 'teeth of 3 and 4', `${fig(c.v34)} m/s`) + total('gear 4', `${fig(abs(c.w4))} rpm, ${c.w4 > 0 ? 'the motor’s way' : 'reversed'}`);
    return term('ratio', fig(c.ratio)) + term('chain', `${fig(c.chain)} m/s`) + term('wheel', `${fig(c.wheelRpm)} rpm`, CSS.blue) + term('one turn of the crank', `${fig(c.development)} m of road`) + total('the bike', `${fig(c.kmh)} km/h`);
  },
  coach(s, c) {
    if (s.kind === 'pair') return reverses(s) ? { title: 'One speed at the touch, two turns', body: `The ${s.contact === 'crossed' ? 'belt' : 'teeth'} move at ${speedOf(s, c.v)} on both wheels. The driven wheel turns ${fig(c.ratio)} times for each turn of the driver, and the other way.` }
      : { title: 'One speed at the touch', body: `The ${s.contact === 'belt' ? 'belt' : 'teeth'} move at ${speedOf(s, c.v)} on both wheels, so the bigger wheel turns slower: ${fig(c.ratio)} of a turn for each turn of the driver, the same way round.` };
    if (s.kind === 'train') return s.idler ? { title: 'The gear between does not count', body: `The teeth move at ${fig(c.v12)} m/s through all three gears. Change the teeth on 2: gear 4 keeps its speed. Gear 2 only sets which way it turns.` }
      : { title: 'Teeth share a speed, a shaft shares a turn', body: `Gears 1 and 2 touch, so their teeth both move at ${fig(c.v12)} m/s. Gears 2 and 3 share a shaft, so they turn together, and the teeth of 3 move at ${fig(c.v34)} m/s instead.` };
    return { title: 'Only the ratio of teeth counts', body: `One turn of the crank pulls ${s.Nf} links through, and that turns the ${s.Nr}-tooth cog ${fig(c.ratio)} times. The cog and the wheel are one shaft. The chain moves at only ${fig(c.chain)} m/s while the bike does ${fig(c.v)} m/s.` };
  },
});

function drawWheels(s, c, h, { stage, tags, th, steps, say }) {
  const ws = wheelsOf(s);
  const lip = (w) => (w.ring ? 1 + 6 / w.n : w.n ? 1 + 2 / w.n : 1);
  const box = [0, 1].map((i) => [min(...ws.map((w) => w.at[i] - w.r * lip(w))), max(...ws.map((w) => w.at[i] + w.r * lip(w)))]);
  const K = min(8.3 / (box[0][1] - box[0][0]), 4.35 / (box[1][1] - box[1][0]));
  const zero = [0, 1].map((i) => (-K * (box[i][0] + box[i][1])) / 2);
  zero[1] -= 0.1;
  const spot = ([x, y]) => [zero[0] + K * x, zero[1] + K * y];
  const key = ws.map((w) => [w.n, w.r.toFixed(5), w.ring]).join('|');
  if (key !== h.key) { h.key = key; ws.forEach((w, i) => { h.gears[i].geometry.dispose(); h.gears[i].geometry = solidGear(w); }); }
  const face = anglesOf(ws, th);
  const zeroFace = anglesOf(ws, 0);
  h.ways = [];
  const tones = [0xd8d2cc, 0x9aa7ad, 0xbdb6ae, 0xa9b4a4];
  ws.forEach((w, i) => {
    const [x, y] = spot(w.at);
    const g = h.gears[i];
    g.visible = true;
    g.material.color.set(tones[i]);
    g.position.set(x, y, w.z);
    g.scale.set(w.r * K, w.r * K, 0.22);
    g.rotation.z = face[i];
    h.hubs[i].visible = !w.ring;
    h.hubs[i].position.set(x, y, w.z + 0.25);
    // A dot on each wheel, to turn it by. On a ring gear it rides on the rim.
    const at = w.ring ? 1 + 3.6 / w.n : w.n ? 1 - 4.4 / max(w.n, 16) : 0.84;
    const dot = (a) => [x + at * w.r * K * cos(a), y + at * w.r * K * sin(a)];
    h.knobs[i].visible = true;
    h.knobs[i].position.set(...dot(face[i] - zeroFace[i] + PI / 2), w.z + 0.35);
    h.ways.push(steps.map((q) => v3(...dot(PI / 2 + w.k * q), w.z + 0.35)));
  });
  while (h.ways.length < 4) h.ways.push(h.ways[0]);
  for (const o of [h.arm, h.road, h.dash, h.frame]) o.draw(GONE);

  // What joins them.
  const belt = s.kind === 'pair' && !ws[0].n;
  if (belt) {
    const loop = beltLoop({ r1: s.r1, r2: s.r2, d: ws[1].at[0], crossed: s.contact === 'crossed' });
    const lead = (u) => [...spot(loop.at(u)), 0.36];
    h.belt.draw(Array.from({ length: 201 }, (_, i) => lead((i / 200) * loop.length)));
    const marks = 26;
    const run = s.r1 * th;
    h.links.draw(...Array.from({ length: marks }, (_, i) => { const a = (i / marks) * loop.length + run; return [0, 1, 2, 3].map((j) => lead(a + (j / 3) * 0.45 * (loop.length / marks))); }));
  } else { h.belt.draw(GONE); h.links.draw(GONE); }

  // The speed where they touch.
  const touches = ws.map((w, i) => [w, i]).filter(([w, i]) => i && w.shaft === undefined);
  const speeds = s.kind === 'pair' ? [c.v] : [c.v12, c.v34];
  const top = max(...speeds);
  touches.forEach(([w], j) => {
    const p = ws[w.from];
    const sign = w.ring ? -1 : 1;
    const b = atan2((w.at[1] - p.at[1]) * sign, (w.at[0] - p.at[0]) * sign);
    const L = (1.35 * speeds[j]) / top;
    const text = s.kind === 'pair' ? speedOf(s, speeds[j]) : `${fig(speeds[j])} m/s`;
    if (belt) { const loop = beltLoop({ r1: s.r1, r2: s.r2, d: w.at[0], crossed: s.contact === 'crossed' }); const u = loop.wrap[0] * s.r1 + 0.32 * loop.span; const [P, Q] = [spot(loop.at(u)), spot(loop.at(u + 0.05 * loop.span))]; const d = v3(Q[0] - P[0], Q[1] - P[1], 0).normalize(); h.v[0].set(v3(P[0] + 0.14 * d.y, P[1] - 0.14 * d.x, 0.5), d, L, text, v3(0.1, -0.3, 0)); return; }
    const P = spot([p.at[0] + p.r * cos(b), p.at[1] + p.r * sin(b)]);
    const way = b + (p.k > 0 ? PI / 2 : -PI / 2);
    h.v[j].set(v3(...P, 0.75), v3(cos(way), sin(way), 0), L, text, v3(0.62 * (cos(b) >= 0 ? 1 : -1), 0.22 * sin(way), 0));
  });
  // Names under the wheels, rates on them.
  const given = s.kind === 'pair';
  const label = (w, i) => (given ? `${fig(w.r)} ${s.unit}` : `${s.idler && i === 2 ? 4 : i + 1}: ${w.n} teeth`);
  const rates = given ? [`${fig(s.w1)} rad/s`, `${fig(abs(c.w2))} rad/s`] : s.idler ? [c.w1, c.w2, c.w4].map((x) => `${fig(abs(x))} rpm`) : [c.w1, c.w2, c.w3, c.w4].map((x) => `${fig(abs(x))} rpm`);
  ws.forEach((w, i) => {
    const [x, y] = spot(w.at);
    const R = w.r * K * lip(w);
    const under = s.kind === 'train' && i === 0 ? -1 : s.kind === 'train' && i === 1 ? 1 : -1;
    if (w.shaft !== undefined) { say(tags.names[i], label(w, i), x + R + 0.62, y + 0.45); return; }
    const right = s.kind === 'train' && i === ws.length - 1;
    const [lx, ly] = right ? [x + R + 0.65, y - 0.1] : w.ring ? [x, y - R - 0.24] : [x, y + under * (R + 0.26)];
    say(tags.names[i], label(w, i), lx, ly);
    say(tags.rates[i], rates[i], lx, right ? ly - 0.34 : y + under * (R + 0.26) + under * 0.34);
    if (w.ring) tags.rates[i].position.set(x, y - R - 0.58, 0.5);
  });
  stage.say(tags.first, given ? `${fig(s.w1)} rad/s` : `${fig(s.rpm)} rpm`);
  const [x0, y0] = spot(ws[0].at);
  tags.first.position.set(x0, y0 - ws[0].r * K * lip(ws[0]) - 0.6, 0.5);
}

/** The back half of a bike, to scale: ring, chain, cog, wheel, and the road going by. */
function drawBike(s, c, h, { stage, tags, th, steps, say }) {
  h.key = 'bike';
  const spec = specOf(s);
  const R = spec.D / 2;
  const K = 5.3 / spec.D;
  const O = [2.05, 0]; // the crank's middle
  const W = [O[0] - STAY * K, 0.02];
  const [rf, rr] = [pitchRadius(s.Nf), pitchRadius(s.Nr)];
  [[O, rf, s.Nf, -th, 0], [W, rr, s.Nr, -th * c.ratio, 0]].forEach(([at, r, n, a, z], i) => {
    const g = h.gears[i];
    if (g.userData.teeth !== n || h.was !== 'bike') { g.geometry.dispose(); g.geometry = solidGear({ n }); g.userData.teeth = n; }
    g.visible = true;
    g.material.color.set(i ? 0xbdb6ae : 0xd8d2cc);
    g.position.set(at[0], at[1], z);
    g.scale.set(r * K, r * K, 0.12);
    g.rotation.z = a;
  });
  h.was = 'bike';
  h.spokes.visible = true;
  h.spokes.position.set(W[0], W[1], -0.1);
  h.spokes.scale.setScalar(R * K * 0.985);
  h.spokes.rotation.z = -th * c.ratio;
  // The chain's own path, seen from the ring: the bike faces right, so the ring turns clockwise and pulls the top run.
  const loop = beltLoop({ r1: rf, r2: rr, d: STAY });
  const lead = (u) => { const [x, y] = loop.at(u); return [O[0] - x * K, y * K + 0.01, 0.2]; };
  const run = rf * th;
  const links = round(loop.length / CHAIN_PITCH);
  const p = loop.length / links;
  h.belt.draw(Array.from({ length: 201 }, (_, i) => lead((i / 200) * loop.length)));
  h.links.draw(...Array.from({ length: ceil(links / 2) }, (_, i) => [lead(2 * i * p + run), lead((2 * i + 0.9) * p + run)]));
  const y0 = W[1] - R * K - 0.09;
  h.road.draw([[-4.5, y0], [4.5, y0]]);
  const gap = 0.9;
  const slide = ((((c.v * c.t * K) % gap) + gap) % gap);
  h.dash.draw(...Array.from({ length: 11 }, (_, i) => { const x = -4.5 + i * gap + gap - slide; return x + 0.4 > 4.5 ? [[4.5, y0 - 0.2], [4.5, y0 - 0.2]] : [[x, y0 - 0.2], [x + 0.4, y0 - 0.2]]; }));
  h.frame.draw([W, O], [W, [O[0] - 0.75, 2.35]], [O, [O[0] - 0.85, 2.7]], [O, [O[0] + 1.9, 1.75]]);
  const L = (s.crank / 1000) * K;
  const pedal = (a) => [O[0] + L * cos(PI / 2 - a), O[1] + L * sin(PI / 2 - a)];
  const P = pedal(th);
  h.arm.draw([[...O, 0.3], [...P, 0.3]]);
  h.knobs[0].visible = true;
  h.knobs[0].position.set(...P, 0.4);
  const rim = (a) => [W[0] + R * K * cos(PI / 2 - a), W[1] + R * K * sin(PI / 2 - a)];
  h.knobs[1].visible = true;
  h.knobs[1].position.set(...rim(th * c.ratio), 0.4);
  h.ways = [steps.map((q) => v3(...pedal(q), 0.4)), steps.map((q) => v3(...rim(q * c.ratio), 0.4))];
  while (h.ways.length < 4) h.ways.push(h.ways[0]);
  const x0 = O[0] - 0.5 * STAY * K;
  h.v[0].set(v3(x0 - 0.3, max(rf, rr) * K * 0.8 + 0.22, 0.5), v3(1, 0, 0), max(0.3, (2.4 * c.chain) / 2), `chain ${fig(c.chain)} m/s`, v3(0.1, 0.28, 0));
  h.v[1].set(v3(W[0], W[1], 0.5), v3(1, 0, 0), min(2.6, 0.24 * c.v), `${fig(c.kmh)} km/h`, v3(-0.2, -0.85, 0));
  say(tags.names[0], `${s.Nf} teeth`, O[0] + 0.25, O[1] - rf * K - 0.3);
  say(tags.names[1], `${s.Nr} teeth`, W[0] - rr * K - 0.6, W[1] + 0.02);
  say(tags.rates[1], `${fig(c.wheelRpm)} rpm`, W[0], W[1] + 0.62 * R * K);
  say(tags.rates[0], `${fig(s.cadence)} rpm`, O[0] + L + 0.35, O[1] - 0.95);
  stage.say(tags.first, `${fig(s.cadence)} rpm`);
  tags.first.position.set(O[0] + L + 0.35, O[1] - 0.95, 0);
}
