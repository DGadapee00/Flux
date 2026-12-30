/**
 * A loudspeaker in the open. Shows that intensity falls as 1/r², so doubling
 * the distance divides the intensity by four and drops the level by about 6 dB,
 * and that two incoherent sources add their intensities, about 3 dB, not their
 * decibel readings.
 *
 * Numbers: OpenStax University Physics Vol. 1 §17.3. A pressure amplitude of
 * 0.656 Pa in 0 °C air (ρ = 1.29 kg/m³, v = 331 m/s) prints 5.04×10⁻⁴ W/m²
 * and 87 dB. The spreading scenarios use a point source with that intensity
 * at 2.00 m.
 *
 * The closed form is I = P/(4πr²) and β = 10 log10(I/I0). The check is the
 * power summed over the sphere, and, for the plane wave, the period average
 * of pressure times particle velocity.
 */
import {
  I0, decibels, intensityFromPressure, intensityFromPressureSamples, radiatedPower,
  sphereIntensity,
} from '@flux/subjects/mechanics/waves.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { WHITE, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, iron } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createDots, createFace, createPerson } from '../scene/bodies.js';
import { defineScene, loopClock, onPhone } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, cos, log10, max, min, round, sin } = Math;

const RHO = 1.29;
const V_AIR = 331;
const DP = 0.656;
const BOOK_I = intensityFromPressure(DP, RHO, V_AIR);
const AT = 2;
const BOOK_P = BOOK_I * 4 * Math.PI * AT * AT;

function fields(state) {
  const pressure = state.kind === 'pressure';
  const one = pressure
    ? intensityFromPressure(state.dp, state.rho, state.speed)
    : sphereIntensity(state.power, state.radius);
  const sources = pressure ? 1 : state.sources;
  const I = one * sources;
  return {
    I,
    beta: decibels(I),
    one,
    sources,
    radius: state.radius,
    pressure,
  };
}

const spread = { kind: 'sphere', power: BOOK_P, radius: AT, sources: 1, dp: DP, rho: RHO, speed: V_AIR, cycles: 0 };
const scenarios = [
  { ...spread, id: 'pressure', short: 'A steady wave', name: 'A 0.656 Pa plane wave, 0 °C air', kind: 'pressure' },
  { ...spread, id: 'spread', short: 'One speaker', name: 'That intensity at 2.00 m, spreading' },
  { ...spread, id: 'pair', short: 'Two speakers', name: 'Two such speakers, incoherent', sources: 2 },
];

const clock = loopClock({ key: 'cycles', end: () => 2, watch: 8 });

/** The speaker, the picture's scale, and the box the sound is drawn in. */
const HORN = [-3.45, 2.0];
const K = 0.82;
const BOX = [-3.8, 3.75, 0.35, 3.75];
const SPREAD = 0.62;
const RAYS = Array.from({ length: 27 }, (_, i) => -SPREAD + (2 * SPREAD * i) / 26);
const inside = ([x, y]) => x >= BOX[0] && x <= BOX[1] && y >= BOX[2] && y <= BOX[3];
const TUBE = { x: [-3.7, 3.6], y: [1.0, 3.0] };

function build(ctx) {
  const stage = createStage(ctx);
  const cone = () => { const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.4), iron()); const mouth = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.09, 0.14, 32).rotateZ(-PI / 2), iron()); mouth.position.x = 0.22; g.add(body, mouth); return stage.add(g); };
  const line = (color, o = {}) => createLines(stage, { color, width: 3.4, opacity: 1, answer: true, most: 200, ...o });
  const you = createPerson(stage, {});
  const patch = (color, opacity) => createFace(stage, { color, opacity });
  return {
    stage, horns: [cone(), cone()], you, hold: grip(you.o, 0.6),
    dots: createDots(stage, { most: 1400, r: 0.024, opacity: 0.6, answer: false }), fronts: createLines(stage, { width: 1.6, opacity: 0.3, most: 400 }), wedge: createLines(stage, { color: M.yellow, width: 1.6, opacity: 0.7, most: 8, answer: true }), squares: [patch(M.yellow, 0.75), patch(M.yellow, 0.35)], tube: createLines(stage, { width: 2.4, opacity: 0.7, most: 6 }),
    win: createWindow(stage, { x: { name: 'distance', unit: 'm', at: [-2.9, 3.4], n: 8 }, y: { name: 'level', unit: 'dB', at: [-3.35, -0.95], n: 5, secret: true } }),
    curve: line(M.yellow), one: line(M.white, { width: 1.8, opacity: 0.5 }), dot: stage.bead(0.11, M.yellow), next: stage.bead(0.08, M.white), steps: createLines(stage, { width: 1.6, opacity: 0.7, most: 8, answer: true }),
    tags: {
      r: stage.tag('', { cls: 'part', rank: 8, answer: true }), I: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }), same: stage.tag('one square here', { cls: 'part', color: CSS.yellow, rank: 6, answer: true }), four: stage.tag('covers four here', { cls: 'part', color: CSS.yellow, rank: 6, answer: true }), step: stage.tag('', { cls: 'part', color: WHITE, rank: 7, answer: true }), alone: stage.tag('one speaker', { cls: 'part', rank: 5, answer: true }),
      way: stage.tag('the air, squeezed and thinned', { cls: 'part', rank: 5 }), hint: stage.tag('Drag the listener', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'intensity', exam: 'u13', title: 'Intensity', scenarios,
  hint: 'A point source spreads its power over a sphere. Twice the distance is a quarter of the intensity, about 6 dB down. A second identical source adds about 3 dB, not a second copy of the level.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => (h.plane ? [] : [{ grip: h.hold, axis: 'x', key: 'radius' }]),
      down: (s, h) => { h.offered = false; h.held = true; },
      move(s, h, x) { s.radius = min(8, max(0.5, round(((x - HORN[0]) / K) * 20) / 20)); },
      up(s, h) { h.held = false; },
    },
  },
  choices: [['sources', 'Speakers', [[1, 'One'], [2, 'Two, side by side']]]],
  get: (s, key) => (key === 'power' ? log10(s.power) : s[key]),
  sliders: [
    ['radius', 'Distance (m)', [0.5, 8, 0.05]],
    ['power', 'Power (mW)', [-6, -1.3, 0.01], CSS.yellow, [10, 1e-3]],
    ['dp', 'Pressure amplitude (Pa)', [0.02, 2, 0.001], CSS.blue],
  ],
  hidden: (s, key) => (s.kind === 'pressure' ? ['radius', 'power', 'sources'] : ['dp']).includes(key),
  set(s, key, x) { s[key] = key === 'power' ? 10 ** x : key === 'sources' ? Number(x) : x; },
  ...clock,
  predictions: [
    {
      id: 'level-distance',
      scenario: 'spread',
      ask: 'Double the distance from the speaker. What happens to the intensity?',
      apply(s) { s.radius *= 2; },
      watch: [{ id: 'I', label: 'the intensity', get: (c) => c.I }],
      mode: 'factor',
      factors: [4, 2, 1, 0.25],
      expect: { I: 0.25 },
      why: 'The same power covers four times the area. The intensity is divided by four, and the level drops by 10 log10(4) = 6.02 dB.',
    },
    {
      id: 'level-pair',
      scenario: 'spread',
      ask: 'Add a second identical speaker at the same place. What happens to the intensity?',
      apply(s) { s.sources += 1; },
      watch: [{ id: 'I', label: 'the intensity', get: (c) => c.I }],
      mode: 'factor',
      factors: [4, 2, 1, 0.25],
      expect: { I: 2 },
      why: 'Incoherent sources add intensities, not decibels. Twice the intensity is 10 log10(2) = 3.01 dB, so 60 dB and 60 dB make 63 dB.',
    },
  ],
  recompute(state, computed) {
    state.power = Math.max(state.power, 1e-8);
    state.radius = Math.max(state.radius, 0.2);
    state.sources = Math.max(1, Math.round(state.sources));
    state.dp = Math.max(state.dp, 1e-4);
    Object.assign(computed, fields(state));
  },
  second(state) {
    const row = fields(state);
    if (state.kind === 'pressure') {
      const got = intensityFromPressureSamples({ dp: state.dp, rho: state.rho, speed: state.speed });
      if (Math.abs(got - row.one) > 1e-6 * Math.max(row.one, 1e-9)) return { I: NaN };
    } else {
      const got = radiatedPower(state.power, state.radius);
      if (Math.abs(got - state.power) > 3e-4 * state.power) return { I: NaN };
    }
    return { I: row.I, beta: row.beta };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const plane = (h.plane = c.pressure);
    const phase = s.cycles;
    h.horns.forEach((o, i) => { o.visible = !plane && i < s.sources; o.position.set(HORN[0] - 0.22, HORN[1] + (s.sources > 1 ? (i ? -0.3 : 0.3) : 0), 0); });
    h.you.o.visible = h.hold.visible = !plane;
    for (const o of [tags.r, tags.same, tags.four, tags.step]) stage.show(o, !plane);
    stage.show(tags.way, plane); stage.show(tags.alone, !plane && s.sources > 1);
    h.squares.forEach((f) => { f.o.visible = !plane; });
    h.next.visible = !plane;
    if (plane) {
      // Slices of air swing back and forth along the tube. Where they crowd, the pressure is high.
      const [x0, x1] = TUBE.x;
      const [y0, y1] = TUBE.y;
      const k = (2 * PI) / 2.4;
      const w = 2 * PI * phase;
      const push = 0.24 * min(1, (s.dp / 0.656) ** 0.5);
      const list = [];
      for (let i = 0; i <= 74; i += 1) { const X = x0 + 0.1 + ((x1 - x0 - 0.2) * i) / 74; const x = X + push * sin(k * X - w); if (x > x0 && x < x1) for (let j = 0; j < 14; j += 1) list.push([x, y0 + 0.1 + ((y1 - y0 - 0.2) * j) / 13, 0]); }
      h.dots.draw(list);
      h.tube.draw([[x0, y0], [x1, y0]], [[x0, y1], [x1, y1]]);
      h.fronts.draw(); h.wedge.draw(); h.one.draw(); h.steps.draw();
      tags.way.position.set(0, y1 + 0.25, 0);
      win.label({ x: { name: 'time, in periods', unit: '', step: 0.5 }, y: { name: onPhone() ? 'pressure' : 'pressure above or below the air', unit: 'Pa' } });
      const most = 1.2 * s.dp;
      win.fit({ x: [0, 2], y: [-most, most] });
      win.face(ctx);
      const p = (t) => -s.dp * cos(k * x0 - 2 * PI * t);
      h.curve.draw(Array.from({ length: 121 }, (_, i) => [win.X(i / 60), win.Y(p(i / 60)), 0.05]));
      h.dot.position.set(win.X(phase), win.Y(p(phase)), 0.1);
      stage.say(tags.I, `I = ${fmt(c.I, 3)} W/m², ${fmt(c.beta, 3)} dB`);
      tags.I.position.set(0.3, 0.3, 0);
      stage.show(tags.hint, false);
      return [];
    }

    h.tube.draw();
    const r = s.radius;
    // Each ray carries the same power. The dots keep their number as they spread, so they thin out.
    const list = [];
    const step = 0.3;
    for (let q = 0; q < s.sources; q += 1) RAYS.forEach((a, i) => {
      for (let d = ((phase * 1.1 + (i % 2) * 0.5 + q * 0.25) % 1) * step + 0.35; d < 7.6; d += step) { const p = [HORN[0] + d * cos(a + q * 0.02), HORN[1] + d * sin(a + q * 0.02), 0]; if (inside(p)) list.push(p); }
    });
    h.dots.draw(list);
    const chains = [];
    for (let d = (phase % 1) * 1.1 + 0.35; d < 7.6; d += 1.1) { const seen = arc(...HORN, d, -SPREAD, SPREAD, 36).filter(inside); if (seen.length > 1) chains.push(seen); }
    h.fronts.draw(...chains);
    const at = (d) => HORN[0] + K * d;
    const x = at(r);
    h.you.place(x, HORN[1] - 1.62, 0, 1.3);
    h.hold.visible = !ctx.blind;
    stage.say(tags.r, `${fmt(r, 3)} m`);
    tags.r.position.set(x, 0.18, 0);
    // One small square at the listener. Its share of the sound covers four of them at twice the distance.
    const side = 0.17;
    const square = (f, X, e) => f.draw([[X - 0.05, HORN[1] - e, 0.4], [X + 0.05, HORN[1] - e * 1.12, 0.4], [X + 0.05, HORN[1] + e * 1.12, 0.4], [X - 0.05, HORN[1] + e, 0.4]]);
    const far = at(2 * r);
    const seen = far < 3.6;
    square(h.squares[0], x, side); square(h.squares[1], far, 2 * side);
    h.squares[1].o.visible = seen;
    h.wedge.draw(...[-1, 1].map((e) => [[HORN[0], HORN[1], 0.3], [seen ? far : x, HORN[1] + e * side * (seen ? 2 : 1), 0.3]]));
    stage.show(tags.same, seen); stage.show(tags.four, seen);
    tags.same.position.set(x, HORN[1] + 0.52, 0); tags.four.position.set(far, HORN[1] + 0.68, 0);

    win.label({ x: { name: 'distance', unit: 'm', step: 1 }, y: { name: 'level', unit: 'dB' } });
    const level = (d) => decibels(sphereIntensity(s.power, d) * s.sources);
    const top = level(0.5);
    win.fit({ x: [0, 8.2], y: [10 * Math.floor((level(8) - 3) / 10), top + 2] });
    win.face(ctx);
    const curve = (off) => Array.from({ length: 101 }, (_, i) => { const d = 0.5 + (7.7 * i) / 100; return [win.X(d), win.Y(level(d) - off), 0.05]; });
    h.curve.draw(curve(0));
    h.one.draw(s.sources > 1 ? curve(decibels(2 * I0)) : []);
    tags.alone.position.set(win.X(7), win.Y(level(7) - 3) - 0.24, 0);
    h.dot.position.set(win.X(r), win.Y(c.beta), 0.1);
    const twice = 2 * r <= 8.2;
    h.next.visible = twice;
    if (twice) h.next.position.set(win.X(2 * r), win.Y(level(2 * r)), 0.1);
    h.steps.draw(...(twice ? [[[win.X(r), win.Y(c.beta), 0.04], [win.X(2 * r), win.Y(c.beta), 0.04], [win.X(2 * r), win.Y(level(2 * r)), 0.04]]] : []));
    stage.show(tags.step, twice);
    stage.say(tags.step, 'twice as far: 6 dB less');
    tags.step.position.set(win.X(2 * r) + (2 * r > 5.5 ? -0.2 : 1.1), win.Y(c.beta) + (2 * r > 5.5 ? 0.25 : -0.1), 0);
    stage.say(tags.I, `${fmt(c.beta, 3)} dB`);
    tags.I.position.set(win.X(r) + 0.55, win.Y(c.beta) + 0.28, 0);
    tags.hint.position.set(0.3, 4.0, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law() {
    return [
      String.raw`I = P/(4\pi r^{2})`,
      String.raw`\beta = 10\log_{10}(I/I_{0})`,
    ];
  },
  readoutCells(state, computed) {
    const rows = [
      ['Intensity', `${fmt(computed.I)} W/m²`],
      ['Level', `${fmt(computed.beta)} dB`],
    ];
    if (computed.pressure) {
      rows.push(
        ['Pressure amplitude', `${fmt(state.dp)} Pa`],
        ['Threshold I0', `${fmt(I0)} W/m²`],
        ['Air', '0 °C, 1.29 kg/m³'],
        ['Wave', 'plane, not a sphere'],
      );
    } else {
      rows.push(
        ['Power', `${fmt(state.power)} W`],
        ['Distance', `${fmt(state.radius)} m`],
        ['Speakers', `${state.sources}`],
        ['One speaker', `${fmt(computed.one)} W/m²`],
      );
    }
    return rows;
  },
  coach(state, computed) {
    if (computed.pressure) {
      return {
        title: 'A pressure amplitude',
        body: [
          String.raw`The intensity is $I = (\Delta p)^{2}/(2\rho v) = ${fmt(computed.I)}\ \mathrm{W/m^{2}}$, so the level is ${fmt(computed.beta)} dB. The air is at $0^{\circ}\mathrm{C}$: $\rho = 1.29\ \mathrm{kg/m^{3}}$ and $v = 331\ \mathrm{m/s}$.`,
          'This is a plane wave. Distance is not in the formula. The graph is the pressure at the left end of the tube, not a level.',
        ],
      };
    }
    const twice = decibels(sphereIntensity(state.power, 2 * state.radius) * state.sources);
    return {
      title: state.sources > 1 ? 'Two speakers' : 'Spreading',
      body: [
        String.raw`At ${fmt(state.radius)} m the intensity is ${fmt(computed.I)} W/m², which is ${fmt(computed.beta)} dB above $10^{-12}\ \mathrm{W/m^{2}}$. Twice as far, the level would be ${fmt(twice)} dB. That drop is $10\log_{10} 4 = 6.02$ dB. A second identical source would add 3.01 dB, not another ${fmt(computed.beta)} dB.`,
        'The wave is a sphere, and none of the power is absorbed on the way. A real room reflects. The dots thin out because the same number of them fills a larger sphere.',
      ],
    };
  },
});
