/**
 * An organ pipe, stopped or open, and two tuning forks. Shows that a tube
 * closed at one end has only odd harmonics and f1 = v/(4L), that an open tube
 * has every whole multiple and f1 = v/(2L), and that two tones beat at |f1 − f2|.
 *
 * Numbers: OpenStax University Physics Vol. 1 §17.5. A stopped pipe with a
 * 128 Hz fundamental in 22.0 °C air prints L = 0.672 m, from v = 344 m/s.
 * The fourth overtone is the n = 9 mode, printed as 1.15 kHz. The forks are
 * §17.6, 256 Hz and 512 Hz, which beat at 256 Hz.
 *
 * The closed form is the mode formula and the beat formula. The check is the
 * period read from a finite-difference pipe, and the spacing of the envelope.
 */
import {
  beatFrequency, beatPeriodFromEnvelope, closedPipeFrequency, closedPipeLength,
  modeFrequency, pipePeriodFromCrossings, soundSpeed, wavelength,
} from '@flux/subjects/mechanics/waves.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { ladder } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createDots } from '../scene/bodies.js';
import { createBars } from '../scene/charts.js';
import { defineScene, loopClock, shortUnit } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, cos, max, min, round, sin } = Math;

const TEMP = 22;
const V0 = soundSpeed(TEMP);
const LENGTH = closedPipeLength(V0, 128);

function fields(state) {
  const v = soundSpeed(state.temp);
  if (state.end === 'beats') {
    const f = beatFrequency(state.f1, state.f2);
    return { v, f, L: state.length, lambda: wavelength(v, state.f1), n: 0, beats: true };
  }
  const n = state.end === 'closed' ? 2 * state.m - 1 : state.m;
  const f = state.end === 'closed' ? closedPipeFrequency(n, v, state.length) : modeFrequency(n, v, state.length);
  return { v, f, L: state.length, lambda: wavelength(v, f), n, beats: false };
}

const base = { temp: TEMP, length: LENGTH, end: 'closed', m: 1, f1: 256, f2: 512, cycles: 0 };
const scenarios = [
  { ...base, id: 'stopped', short: 'Closed end', name: 'Stopped pipe, 128 Hz, 22.0 °C' },
  { ...base, id: 'open', short: 'Both ends open', name: 'The same pipe, open at both ends', end: 'open' },
  { ...base, id: 'close', short: 'Forks, nearly alike', name: 'Forks at 256 Hz and 260 Hz', end: 'beats', f2: 260 },
  { ...base, id: 'forks', short: 'Forks, an octave', name: 'Forks at 256 Hz and 512 Hz', end: 'beats' },
];

const clock = loopClock({ key: 'cycles', end: () => 2, watch: 6 });
const MOUTH = -3.3;
const TUBE = { y: 2.2, half: 0.6 };
const FIVE = [1, 2, 3, 4, 5];
const N = 900;

function build(ctx) {
  const stage = createStage(ctx);
  const add = (g, m) => stage.add(new THREE.Mesh(g, m));
  const cap = add(new THREE.BoxGeometry(0.16, 2 * TUBE.half + 0.2, 0.4), steel());
  const end = stage.bead(0.12, M.white, false);
  const line = (color, o = {}) => createLines(stage, { color, width: 3.2, opacity: 1, answer: true, most: 300, ...o });
  const fork = () => { const g = new THREE.Group(); const tines = [-1, 1].map((e) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.08).translate(0.31, 0, 0), iron()); m.position.y = 0.1 * e; return m; }); const back = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.25, 0.08), iron()); const stem = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.08), iron()); stem.position.x = -0.16; g.add(back, stem, ...tines); stage.add(g); return { g, tines }; };
  return {
    stage, cap, end, hold: grip(end, 0.45), forks: [fork(), fork()],
    air: createDots(stage, { most: 1200, r: 0.026, answer: false }), walls: createLines(stage, { width: 4, opacity: 0.85, most: 6 }), swing: line(M.yellow, { width: 2 }), still: [0, 1, 2, 3, 4, 5].map(() => stage.bead(0.07, M.white)), dims: createLines(stage, { width: 1.4, opacity: 0.55, most: 8 }),
    bars: createBars(stage, [...FIVE.map(() => ['', M.white, 'var(--dim)']), ['', M.yellow, CSS.yellow]], { w: 0.7 }),
    tops: [M.blue, M.gold].map((color) => line(color, { width: 2, most: N, answer: false })), win: createWindow(stage, { x: { name: 'time', unit: 's', at: [-2.9, 3.4], n: 6, secret: true }, y: { name: 'the two together', unit: '', at: [-3.35, -0.75], n: 4, secret: true } }), sum: line(M.yellow, { width: 1.8, most: N }), shell: line(M.white, { width: 2, opacity: 0.8 }), now: createLines(stage, { width: 1.4, opacity: 0.6, most: 4 }), dot: stage.bead(0.09, M.yellow),
    tags: {
      L: stage.tag('', { cls: 'part', rank: 8, answer: true }), left: stage.tag('open', { cls: 'part', rank: 5 }), right: stage.tag('', { cls: 'part', rank: 5 }), node: stage.tag('white: air that stays still', { cls: 'part', rank: 6, answer: true }), title: stage.tag('notes this pipe can hold (Hz)', { cls: 'part', rank: 6, answer: true }), beat: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      one: stage.tag('', { cls: 'part', color: CSS.blue, rank: 8, given: true }), two: stage.tag('', { cls: 'part', color: CSS.gold, rank: 8, given: true }), hint: stage.tag('Drag the end of the pipe', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'pipe-modes', exam: 'u13', title: 'Pipe modes', scenarios,
  hint: 'A stopped pipe holds only odd harmonics, and its lowest note is v/(4L). Open both ends and every whole multiple appears, at twice that fundamental. Two close tones beat at the difference.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => (h.beats ? [] : [{ grip: h.hold, axis: 'x', key: 'length' }]),
      down: (s, h) => { h.offered = false; h.held = true; },
      move(s, h, x) { s.length = min(2, max(0.2, round(((x - MOUTH) / h.fit) * 200) / 200)); },
      up(s, h) { h.held = false; },
    },
  },
  choices: [
    ['end', 'Sounding', [['closed', 'A pipe, one end closed'], ['open', 'A pipe, both ends open'], ['beats', 'Two forks']]],
    ['m', 'Mode', FIVE.map((n) => [n, ['Lowest', 'Second', 'Third', 'Fourth', 'Fifth'][n - 1]])],
  ],
  sliders: [
    ['length', 'Length (m)', [0.2, 2, 0.001]],
    ['temp', 'Air temperature (°C)', [0, 40, 0.5]],
    ['f1', 'Fork 1 (Hz)', [200, 600, 1], CSS.blue],
    ['f2', 'Fork 2 (Hz)', [200, 600, 1], CSS.gold],
  ],
  hidden: (s, key) => (s.end === 'beats' ? ['length', 'temp', 'm'] : ['f1', 'f2']).includes(key),
  set(s, key, x) { s[key] = key === 'm' ? Number(x) : x; },
  ...clock,
  predictions: [
    {
      id: 'pipe-length',
      scenario: 'stopped',
      ask: 'Double the length of the stopped pipe. What happens to the fundamental?',
      apply(s) { s.length *= 2; },
      watch: [{ id: 'f', label: 'the frequency', get: (c) => c.f }],
      mode: 'factor',
      factors: [4, 2, 1, 0.5],
      expect: { f: 0.5 },
      why: 'f1 = v/(4L). Twice the length halves the frequency. The speed of sound did not change.',
    },
    {
      id: 'pipe-open',
      scenario: 'stopped',
      ask: 'Open the stopped end, and keep the length. What happens to the fundamental?',
      apply(s) { s.end = 'open'; },
      watch: [{ id: 'f', label: 'the frequency', get: (c) => c.f }],
      mode: 'factor',
      factors: [4, 2, 1, 0.5],
      expect: { f: 2 },
      why: 'An open pipe fits half a wavelength, so f1 = v/(2L). That is twice the stopped fundamental, v/(4L).',
    },
    {
      id: 'pipe-beats',
      scenario: 'close',
      ask: 'The forks are 4 Hz apart. Move the higher one so that they are 2 Hz apart. What happens to the number of beats each second?',
      apply(s) { s.f2 = 258; },
      watch: [{ id: 'f', label: 'the beats each second', get: (c) => c.f }],
      mode: 'factor',
      factors: [4, 2, 1, 0.5],
      expect: { f: 0.5 },
      why: 'The beat frequency is |f₂ − f₁|. Half the difference is half as many beats, so each swell lasts twice as long.',
    },
  ],
  recompute(state, computed) {
    state.length = Math.max(state.length, 0.05);
    state.m = Math.max(1, Math.round(state.m));
    Object.assign(computed, fields(state));
  },
  second(state) {
    const row = fields(state);
    if (row.beats) {
      const got = beatPeriodFromEnvelope({ f1: state.f1, f2: state.f2 });
      const want = 1 / row.f;
      if (!(Math.abs(got - want) <= 0.04 * want)) return { f: NaN };
      return { v: row.v, f: row.f };
    }
    const got = pipePeriodFromCrossings({
      speed: row.v, length: state.length, end: state.end, harmonic: row.n,
    });
    const want = 1 / row.f;
    if (!(Math.abs(got - want) <= 0.006 * want)) return { f: NaN };
    return { v: row.v, f: row.f, L: row.L };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const beats = (h.beats = c.beats);
    h.cap.visible = !beats && s.end === 'closed';
    h.end.visible = h.hold.visible = !beats && !ctx.blind;
    h.air.o.visible = !beats;
    h.forks.forEach((f) => { f.g.visible = beats; });
    h.dot.visible = beats;
    for (const o of [tags.L, tags.left, tags.right, tags.node, tags.title]) stage.show(o, !beats);
    for (const o of [tags.one, tags.two, tags.beat]) stage.show(o, beats);
    if (beats) {
      h.walls.draw(); h.swing.draw(); h.dims.draw(); h.bars.hide(); h.still.forEach((o) => { o.visible = false; });
      const gap = max(c.f, 0.5);
      const last = min(2 / gap, 30 / s.f1 * 40);
      const t = (s.cycles / 2) * last;
      // The drawn time is long, so the forks are drawn shaking slowly.
      h.forks.forEach((f, i) => { const y = i ? 1.35 : 2.95; const a = 0.1 * sin(2 * PI * s.cycles * (i ? 6 * (s.f2 / s.f1) : 6)); f.g.position.set(-3.45, y, 0); f.tines[0].rotation.z = -a; f.tines[1].rotation.z = a; });
      const X = (u) => win.at.x[0] + 0.4 + ((win.at.x[1] - win.at.x[0] - 0.4) * u) / last;
      [s.f1, s.f2].forEach((f, i) => h.tops[i].draw(Array.from({ length: N + 1 }, (_, j) => { const u = (last * j) / N; return [X(u), (i ? 1.35 : 2.95) + 0.36 * sin(2 * PI * f * u), 0.05]; })));
      const { unit, times } = shortUnit(last, 's');
      win.label({ x: { unit, times } });
      win.fit({ x: [0, last], y: [-2.3, 2.3] });
      win.face(ctx);
      const both = (u) => sin(2 * PI * s.f1 * u) + sin(2 * PI * s.f2 * u);
      const env = (u) => 2 * abs(cos(PI * (s.f2 - s.f1) * u));
      h.sum.draw(Array.from({ length: N + 1 }, (_, j) => { const u = (last * j) / N; return [win.X(u), win.Y(both(u)), 0.04]; }));
      h.shell.draw(...[-1, 1].map((e) => Array.from({ length: 121 }, (_, j) => { const u = (last * j) / 120; return [win.X(u), win.Y(e * env(u)), 0.06]; })));
      h.now.draw([[win.X(t), win.at.y[0], 0.03], [win.X(t), win.at.y[1], 0.03]]);
      h.dot.position.set(win.X(t), win.Y(env(t)), 0.1);
      stage.say(tags.one, `${fmt(s.f1, 4)} Hz`); stage.say(tags.two, `${fmt(s.f2, 4)} Hz`);
      tags.one.position.set(-3.35, 3.35, 0); tags.two.position.set(-3.35, 1.75, 0);
      stage.say(tags.beat, `${fmt(c.f, 3)} beats a second`);
      tags.beat.position.set(1.2, win.at.y[1] + 0.25, 0);
      stage.show(tags.hint, false);
      return [];
    }

    win.hide(); h.tops.forEach((o) => o.draw()); h.sum.draw(); h.shell.draw(); h.now.draw();
    if (!h.held) h.fit = 6.6 / ladder(1.02 * s.length);
    const len = h.fit * s.length;
    const right = MOUTH + len;
    const { y, half } = TUBE;
    h.walls.draw([[MOUTH, y - half], [right, y - half]], [[MOUTH, y + half], [right, y + half]]);
    h.cap.position.set(right + 0.08, y, 0);
    h.end.position.set(right, y + half, 0.3);
    // How far the air swings along the pipe at each place. It is largest at an open end and zero at a closed one.
    const k = (c.n * PI) / (s.end === 'closed' ? 2 : 1);
    const shape = (f) => cos(k * f);
    const beat = ctx.blind ? 0 : cos(2 * PI * s.cycles);
    const room = 0.42 * min(0.5, len / c.n / 2.6);
    const cols = round(len / 0.13);
    const list = [];
    for (let i = 0; i <= cols; i += 1) { const f = i / cols; const x = MOUTH + len * f + room * shape(f) * beat; for (let j = 0; j < 9; j += 1) list.push([x, y - half + 0.12 + ((2 * half - 0.24) * j) / 8, 0]); }
    h.air.draw(list);
    h.swing.draw(...[-1, 1].map((e) => Array.from({ length: 121 }, (_, i) => [MOUTH + (len * i) / 120, y + 0.85 * half * e * shape(i / 120), 0.2])));
    const count = s.end === 'closed' ? s.m : c.n;
    h.still.forEach((o, i) => { o.visible = i < count; o.position.set(MOUTH + len * ((2 * i + 1) / c.n) * (s.end === 'closed' ? 1 : 0.5), y, 0.25); });
    const yd = y - half - 0.3;
    h.dims.draw([[MOUTH, yd], [right, yd]], [[MOUTH, yd - 0.08], [MOUTH, yd + 0.08]], [[right, yd - 0.08], [right, yd + 0.08]]);
    stage.say(tags.L, `${fmt(s.length, 3)} m`);
    tags.L.position.set((MOUTH + right) / 2, yd - 0.22, 0);
    tags.left.position.set(MOUTH, y + half + 0.25, 0);
    stage.say(tags.right, s.end === 'closed' ? 'closed' : 'open');
    tags.right.position.set(right, y + half + 0.32, 0);
    tags.node.position.set((MOUTH + right) / 2, y + half + 0.3, 0);

    const of = (m) => (s.end === 'closed' ? 2 * m - 1 : m);
    const f1 = c.f / c.n;
    const at = (m) => -2.7 + (m - 1) * 1.35;
    const top = ladder(1.02 * of(5) * f1);
    h.bars.draw([...FIVE.map((m) => ({ x: at(m), from: 0, to: of(m) * f1, text: m === s.m ? '' : fmt(of(m) * f1, 4), off: m === s.m })), { x: at(s.m), from: 0, to: c.f, text: fmt(c.f, 4) }], { y: -3.3, k: 2.7 / top, x: [-3.4, 3.4] });
    h.bars.rows.forEach((o, i) => stage.say(o.name, ctx.blind ? '' : `n = ${i < 5 ? of(i + 1) : c.n}`));
    tags.title.position.set(-2.0, -0.2, 0);
    tags.hint.position.set(0.3, 4.0, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law() {
    return [
      String.raw`f_n = nv/(4L)\ \mathrm{(stopped,\ odd\ n)}`,
      String.raw`f_n = nv/(2L)\ \mathrm{(open)}`,
    ];
  },
  readoutCells(state, computed) {
    if (computed.beats) {
      return [
        ['Beat frequency', `${fmt(computed.f)} Hz`],
        ['Sound speed', `${fmt(computed.v)} m/s`],
        ['Lower fork', `${fmt(state.f1)} Hz`],
        ['Upper fork', `${fmt(state.f2)} Hz`],
        ['Air', `${fmt(state.temp)} °C`],
        ['Beat period', `${fmt(1 / computed.f)} s`],
      ];
    }
    return [
      ['Frequency', `${fmt(computed.f)} Hz`],
      ['Sound speed', `${fmt(computed.v)} m/s`],
      ['Length', `${fmt(state.length)} m`],
      ['Harmonic n', `${computed.n}`],
      ['Wavelength', `${fmt(computed.lambda)} m`],
      ['Ends', state.end === 'closed' ? 'one closed' : 'both open'],
    ];
  },
  coach(state, computed) {
    if (computed.beats) {
      return {
        title: 'Two forks',
        body: [
          String.raw`The beat frequency is $|f_2 - f_1| = ${fmt(computed.f)}$ Hz. The lower graph is the true sum of the two waves, over two beats. The forks are drawn shaking slowly.`,
          computed.f > 20
            ? 'A beat this fast is an octave, not the slow throb of two close notes. The same formula gives that throb when the forks are a few hertz apart.'
            : 'The two waves drift in and out of step. In step they add, and half a beat later they cancel. The ear hears one note that swells and fades.',
        ],
      };
    }
    const stopped = state.end === 'closed';
    return {
      title: stopped ? 'Stopped pipe' : 'Open pipe',
      body: [
        String.raw`At ${fmt(state.temp)} °C the sound speed is ${fmt(computed.v)} m/s. Mode ${computed.n} of a ${fmt(state.length)} m pipe sounds at ${fmt(computed.f)} Hz.`,
        stopped
          ? 'A stopped end is a displacement node. An open end is an antinode. Only odd n fits. The dots are the air, slowed down, with its swing enlarged. The curves show how far each slice swings along the pipe.'
          : 'Both ends open, so half a wavelength fits and every whole n is allowed. The same length as the 128 Hz stopped pipe sounds at 256 Hz. End correction, a fraction of the radius, is not in f = nv/(2L).',
      ],
    };
  },
});
