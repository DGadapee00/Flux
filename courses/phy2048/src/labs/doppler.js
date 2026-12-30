/**
 * A train and a listener, seen from above, then a jet past the speed of sound. Shows that the crests crowd ahead of
 * a moving horn and stretch behind it, that a moving source and a moving listener at one speed do not give the same
 * pitch, and that past Mach 1 the crests form a cone.
 *
 * Numbers: OpenStax University Physics Vol. 1 §17.7, "Calculating a Doppler Shift". A 150 Hz horn at 35.0 m/s
 * in 340 m/s air prints 167 Hz on the way in and 136 Hz on the way out, shifts of 17 Hz and 14 Hz.
 * The jet is §17.8: 3529.60 km/h, Mach 2.85. The cone angle is computed here.
 *
 * The closed form is f' = f(v + vo)/(v − vs) and sin θ = 1/M. The check is a
 * pulse train's arrival gaps, and the tangent from the source to a wavefront. A train that passes to one side uses
 * the part of its velocity along the line from the horn to the listener, where it was when the sound left.
 */
import {
  doppler, dopplerFromArrivals, machAngle, machAngleFromWavefront,
} from '@flux/subjects/mechanics/waves.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { WHITE, ladder, take } from '@flux/shells/scene/parts.js';
import { CSS, M, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createBody, createPerson, v3 } from '../scene/bodies.js';
import { defineScene, loopClock } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, asin, floor, hypot, max, min, round, sign, tan } = Math;

const F = 150;
const V = 340;
const VS = 35;
const JET = (3529.6 * 1000) / 3600;
const SOUND = JET / 2.85;
const DEG = PI / 180;

const horn = { f: F, v: V, vs: VS, vo: 0, kind: 'horn', miss: 12, cycles: 0 };
const scenarios = [
  { ...horn, id: 'approach', short: 'Coming', name: 'A 150 Hz horn approaching at 35.0 m/s' },
  { ...horn, id: 'recede', short: 'Going', name: 'The same horn, going away', vs: -VS },
  { ...horn, id: 'pass', short: 'Passing by', name: 'It passes 12 m from you', kind: 'pass' },
  { ...horn, id: 'walker', short: 'You move', name: 'You drive toward a still horn at 35.0 m/s', vs: 0, vo: VS },
  { ...horn, id: 'shock', short: 'Past Mach 1', name: 'Mach 2.85, 3529.60 km/h', v: SOUND, vs: JET, kind: 'shock' },
];
const passing = (s) => s.kind === 'pass';

/** The track is 180 m long in the picture. A passing train crosses all of it, and x is measured from the listener. */
const VIEW = 180;
const REACH = 85;
const place = (s) => (s.cycles - 1) * REACH;
const lineSpeed = (s) => (passing(s) ? (-abs(s.vs) * place(s)) / hypot(place(s), s.miss) : s.vs);

function fields(state) {
  const supersonic = state.vs > state.v;
  const mach = abs(state.vs) / state.v;
  const vsLine = lineSpeed(state);
  const fObs = supersonic ? state.f : doppler({ f: state.f, v: state.v, vo: state.vo, vs: vsLine });
  const speed = min(abs(state.vs), 0.95 * state.v);
  const fin = doppler({ f: state.f, v: state.v, vs: speed });
  const fout = doppler({ f: state.f, v: state.v, vs: -speed });
  return {
    fObs, M: mach, theta: supersonic ? machAngle(mach) : 0, supersonic, shift: fObs - state.f, vsLine,
    fin, fout, rise: fin - state.f, drop: state.f - fout,
  };
}

/** Seconds that one showing covers. Two cycles of the clock are one showing. */
const lasts = (s) => (passing(s) ? (2 * REACH) / max(1, abs(s.vs)) : s.vs > s.v ? 130 / s.vs : 1.5);
const clock = loopClock({ key: 'cycles', end: () => 2, watch: (s) => (passing(s) ? 11 : s.vs > s.v ? 6 : 8) });

const K = 7.4 / VIEW;
const TRACK = 2.0;
const BOX = [-3.75, 3.75, 0.45, 3.65];

/** A circle about (x, y), as the runs of it that lie in the box. */
function ring(x, y, r) {
  const runs = [];
  let now = [];
  for (const p of arc(x, y, r, 0, 2 * PI, 96)) {
    if (p[0] >= BOX[0] && p[0] <= BOX[1] && p[1] >= BOX[2] && p[1] <= BOX[3]) now.push([p[0], p[1], 0.02]);
    else { if (now.length > 1) runs.push(now); now = []; }
  }
  if (now.length > 1) runs.push(now);
  return runs;
}

function build(ctx) {
  const stage = createStage(ctx);
  const line = (color, o = {}) => createLines(stage, { color, width: 3.2, opacity: 1, answer: true, most: 200, ...o });
  const you = createPerson(stage, { color: 0xc08a3e });
  const dot = stage.bead(0.12, M.yellow);
  return {
    stage, train: createBody(stage, 'trainTop', 0xb8573f), jet: createBody(stage, 'planeTop', 0x9aa4ad), car: createBody(stage, 'carTop', 0xc08a3e), you, dot,
    holds: { speed: grip(dot, 0.45), miss: grip(you.o, 0.5) },
    track: createLines(stage, { width: 1.6, opacity: 0.45, most: 80 }), crests: createLines(stage, { color: M.blue, width: 2.2, opacity: 0.8, most: 1800 }), cone: line(M.red, { width: 3 }), sight: line(M.white, { width: 1.3, opacity: 0.5 }),
    v: stage.force(M.white, WHITE, 7),
    win: createWindow(stage, { x: { name: '', unit: '', at: [-2.9, 3.4], n: 6 }, y: { name: '', unit: '', at: [-3.35, -0.95], n: 4, secret: true } }),
    main: line(M.yellow), other: line(M.gold, { width: 2.2, opacity: 0.8 }), level: createLines(stage, { width: 1.4, opacity: 0.55, most: 40, answer: true }),
    tags: {
      you: stage.tag('you', { cls: 'part', rank: 6 }), f: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }), sent: stage.tag('', { cls: 'part', rank: 6, answer: true }), main: stage.tag('', { cls: 'part', color: CSS.yellow, rank: 7, answer: true }), other: stage.tag('', { cls: 'part', color: CSS.gold, rank: 7, answer: true }), every: stage.tag('', { cls: 'part', color: CSS.blue, rank: 4 }),
      hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'doppler', exam: 'u13', title: 'Doppler effect', scenarios,
  hint: 'A source moving toward you raises the pitch more than you do by moving toward the source at the same speed. Past the speed of sound the crests pile into a cone.',
  scene: {
    views: { front: { label: 'Above', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => (h.kind === 'pass' ? [{ grip: h.holds.miss, axis: 'y', key: 'miss' }] : [{ grip: h.holds.speed, axis: 'x', key: 'speed' }]),
      down: (s, h) => { take(s, h); s.run.goal = null; },
      move(s, h, at, { key }) {
        if (key === 'miss') { s.miss = min(32, max(3, round((TRACK - 0.1 - at) / K))); return; }
        const [a, b] = h.win.at.x;
        const [lo, hi] = h.win.range.x;
        const x = lo + ((at - a) / (b - a)) * (hi - lo);
        if (h.kind === 'shock') s.vs = s.v * min(4.9, max(1.05, Number(x.toFixed(2)))); else s[h.moves] = min(hi, max(lo, round(x)));
      },
      up(s, h) { h.held = false; clock.pace(s); s.run.playing = true; },
    },
  },
  choices: [['kind', 'Where you are', [['horn', 'On its line'], ['pass', 'Beside the track'], ['shock', 'Under a jet']]]],
  sliders: [
    ['vs', 'Speed of the source toward you (m/s)', (s) => (s.kind === 'shock' ? [350, 1700, 1] : passing(s) ? [5, 100, 1] : [-120, 120, 1]), CSS.yellow],
    ['vo', 'Your speed toward the source (m/s)', [-80, 120, 1], CSS.gold],
    ['f', 'Pitch it sends (Hz)', [50, 400, 1]],
    ['miss', 'Your distance from the track (m)', [3, 32, 1]],
    ['v', 'Speed of sound (m/s)', [300, 400, 1], CSS.blue],
  ],
  hidden: (s, key) => (key === 'miss' ? !passing(s) : key === 'vo' ? s.kind !== 'horn' : key === 'f' ? s.kind === 'shock' : false),
  set(s, key, x) {
    s[key] = x;
    if (key !== 'kind') return;
    if (x === 'shock') Object.assign(s, { vs: max(s.vs, 1.5 * s.v), vo: 0 });
    else if (abs(s.vs) >= s.v) s.vs = VS;
    if (x === 'pass') Object.assign(s, { vo: 0, vs: max(5, abs(s.vs)) });
  },
  ...clock,
  predictions: [
    {
      id: 'doppler-who',
      scenario: 'approach',
      ask: 'Keep 35.0 m/s, but let the listener drive toward a still horn. What happens to the pitch?',
      apply(s) { s.vs = 0; s.vo = VS; },
      watch: [{ id: 'f', label: 'the observed frequency', get: (c) => c.fObs }],
      mode: 'dir',
      expect: { f: 'smaller' },
      why: 'The listener adds speed in the numerator, f(v + vo)/v. The horn subtracts it in the denominator, fv/(v − vs), and that raises the pitch more.',
    },
    {
      id: 'doppler-cone',
      scenario: 'approach',
      ask: 'Send the horn at twice the speed of sound. Does a shock cone form?',
      apply(s) { s.vs = 2 * s.v; },
      watch: [{ id: 'cone', label: 'a shock cone', get: (c) => c.supersonic, mode: 'bool' }],
      expect: { cone: true },
      why: 'Past Mach 1 the source outruns its own crests. They pile up on a cone with sin θ = v/vs. The subsonic formula has already divided by zero.',
    },
    {
      id: 'horn-recede',
      scenario: 'approach',
      ask: 'The train has passed and is receding at the same speed. What happens to the pitch?',
      apply(s) { s.vs = -s.vs; },
      watch: [{ id: 'f', label: 'the pitch', get: (c) => c.fObs }],
      mode: 'dir',
      expect: { f: 'smaller' },
      why: 'Receding puts a plus in the denominator, fv/(v + vs). The pitch falls, and it falls by less than the rise on the way in.',
    },
    {
      id: 'horn-symmetry',
      scenario: 'approach',
      ask: 'Double the train\'s speed. Is the rise on the way in equal to the drop on the way out?',
      apply(s) { s.vs *= 2; },
      watch: [{ id: 'same', label: 'the rise equals the drop', get: (c) => Math.abs(c.rise - c.drop) < 0.5, mode: 'bool' }],
      expect: { same: false },
      why: 'fv/(v − vs) and fv/(v + vs) are not symmetric about f. The way in always shifts more than the way out.',
    },
  ],
  recompute(state, computed) {
    state.f = max(state.f, 1);
    state.v = max(state.v, 1);
    if (abs(state.vs - state.v) < 0.5) state.vs = state.v + 0.5;
    if (state.vo <= -state.v) state.vo = 0.5 - state.v;
    Object.assign(computed, fields(state));
  },
  second(state) {
    if (state.vs > state.v) {
      const mach = state.vs / state.v;
      return { fObs: state.f, theta: machAngleFromWavefront(mach) };
    }
    const heard = (vs, vo = 0) => dopplerFromArrivals({ f: state.f, v: state.v, vo, vs });
    const speed = min(abs(state.vs), 0.95 * state.v);
    return { fObs: heard(lineSpeed(state), state.vo), fin: heard(speed), fout: heard(-speed), theta: 0 };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const shock = c.supersonic;
    const pass = passing(s) && !shock;
    h.kind = shock ? 'shock' : pass ? 'pass' : 'horn';
    const t = (s.cycles / 2) * lasts(s);
    // Everything along the track, in meters from the middle of the picture. A source going away heads left.
    const still = abs(s.vs) < 1e-6;
    const from = pass ? -REACH : shock ? -80 : still ? -55 : s.vs > 0 ? -70 : 45;
    const src = (q) => from + (pass ? abs(s.vs) : s.vs) * q;
    const ear = shock ? 35 : pass ? 0 : 66 - s.vo * (t - (s.vo > 0 ? 0 : lasts(s)));
    const X = (m) => K * m;
    const x = X(src(t));
    const heads = s.vs < 0 && !pass ? PI : 0;
    h.train.o.visible = !shock; h.jet.o.visible = shock;
    h.train.place(x, TRACK, heads, 0.5, 0.1); h.jet.place(x, TRACK, 0, 0.42, 0.2);
    const below = pass ? s.miss * K + 0.1 : shock ? 1.15 : 0;
    const driving = abs(s.vo) > 0.5 && !shock && !pass;
    h.car.o.visible = driving; h.you.o.visible = !driving;
    h.car.place(X(ear), TRACK, s.vo > 0 ? PI : 0, 0.36, 0.1);
    const feet = pass || shock ? TRACK - below - 0.25 : TRACK - 0.25;
    h.you.place(X(ear), feet, 0, 0.55);
    h.you.o.position.z = 0.3;
    h.track.draw(...(shock ? [] : [[[-3.75, TRACK - 0.09], [3.75, TRACK - 0.09]], [[-3.75, TRACK + 0.09], [3.75, TRACK + 0.09]]]));
    tags.you.position.set(X(ear), feet - 0.2, 0);

    // The crests. Drawing one of every few keeps them about as far apart as they look here, at their true places.
    const T = 1 / s.f;
    const every = max(1, round(20 / (max(s.v, shock ? 0.75 * s.vs : 0) * T)));
    const gap = every * T;
    const runs = [];
    const now = floor(t / gap) * gap;
    const oldest = shock ? 60 : 12;
    for (let i = 0; i < oldest; i += 1) { const q = now - i * gap; const r = s.v * (t - q); if (r > 0.5) runs.push(...ring(X(src(q)), TRACK, K * r)); }
    h.crests.draw(...(ctx.blind ? [] : runs));
    stage.say(tags.every, every > 1 ? `the lines are every ${every}${every % 10 === 1 && every !== 11 ? 'st' : every % 10 === 2 && every !== 12 ? 'nd' : every % 10 === 3 && every !== 13 ? 'rd' : 'th'} crest` : 'the lines are the crests');
    tags.every.position.set(-2.4, 0.2, 0);
    stage.show(tags.every, !ctx.blind);
    const lead = shock ? 0.55 : 0.75;
    const v = shock || pass ? abs(s.vs) : s.vs;
    if (still) h.v.set(v3(X(ear) - 0.5 * sign(s.vo), TRACK, 0.4), v3(-sign(s.vo) || 1, 0, 0), driving ? 0.7 : 0, `${fmt(abs(s.vo), 3)} m/s`, v3(0, 0.3, 0));
    else h.v.set(v3(x + sign(v) * lead, TRACK, 0.4), v3(sign(v), 0, 0), 0.7, `${fmt(abs(v), 3)} m/s`, v3(0, 0.3, 0));
    h.sight.draw(...(pass && !ctx.blind ? [[[x, TRACK, 0.05], [X(ear), feet + 0.4, 0.05]]] : []));
    if (shock) {
      const back = x - BOX[0];
      const rise = min(tan(c.theta) * back, 1.6);
      h.cone.draw(...[-1, 1].map((e) => [[x, TRACK, 0.08], [x - rise / tan(c.theta), TRACK + e * rise, 0.08]]));
    } else h.cone.draw();

    const hears = shock ? (x - X(ear)) * tan(c.theta) >= TRACK - feet - 0.4 : true;
    stage.say(tags.f, shock ? (hears ? 'the boom has reached you' : 'you hear nothing yet') : `you hear ${fmt(c.fObs, 4)} Hz`);
    tags.f.position.set(1.7, 0.2, 0);

    h.holds.speed.visible = !pass && !ctx.blind; h.holds.miss.visible = pass && !ctx.blind;
    const dash = (y) => Array.from({ length: 24 }, (_, i) => [0, 0.55].map((e) => [win.at.x[0] + ((i + e) / 24) * (win.at.x[1] - win.at.x[0]), win.Y(y), 0.03]));
    if (shock) {
      win.label({ x: { name: 'Mach number', unit: '', step: 1 }, y: { name: 'half-angle of the cone', unit: '°', times: 1 / DEG, step: 30 } });
      win.fit({ x: [0, 5], y: [0, 95 * DEG] });
      win.face(ctx);
      h.main.draw(Array.from({ length: 121 }, (_, i) => { const m = 1 + 4 * (i / 120) ** 2; return [win.X(m), win.Y(asin(1 / m)), 0.05]; }));
      h.other.draw(); h.level.draw();
      h.dot.position.set(win.X(min(5, c.M)), win.Y(c.theta), 0.1);
      stage.say(tags.main, `${fmt(c.theta / DEG, 3)}°`);
      tags.main.position.set(win.X(min(4.6, c.M)) + 0.45, win.Y(c.theta) + 0.25, 0);
      stage.show(tags.other, false); stage.show(tags.sent, false);
    } else if (pass) {
      const span = max(1.35 * max(c.rise, c.drop), 2);
      win.label({ x: { name: 'where the train is when the sound leaves', unit: 'm', step: 20 }, y: { name: 'what you hear', unit: 'Hz', times: 1, step: undefined } });
      win.fit({ x: [-REACH, REACH], y: [s.f - span, s.f + span] });
      win.face(ctx);
      h.main.draw(Array.from({ length: 161 }, (_, i) => { const m = REACH * (i / 80 - 1); return [win.X(m), win.Y(doppler({ f: s.f, v: s.v, vs: (-abs(s.vs) * m) / hypot(m, s.miss) })), 0.05]; }));
      h.other.draw(); h.level.draw(...dash(s.f));
      h.dot.position.set(win.X(place(s)), win.Y(c.fObs), 0.1);
      stage.show(tags.other, false); stage.show(tags.main, false); stage.show(tags.sent, true);
    } else {
      // One curve for each of the two that can move. They touch at rest and part as the speed grows.
      h.moves = abs(s.vs) > 0.5 || !driving ? 'vs' : 'vo';
      const far = min(0.8 * s.v, max(120, ladder(1.02 * max(abs(s.vs), abs(s.vo)))));
      const two = abs(s.vs) > 0.5 && driving;
      const src2 = (u) => doppler({ f: s.f, v: s.v, vo: two ? s.vo : 0, vs: u });
      const ear2 = (u) => doppler({ f: s.f, v: s.v, vo: u, vs: two ? s.vs : 0 });
      win.label({ x: { name: 'speed toward each other', unit: 'm/s', step: undefined }, y: { name: 'what you hear', unit: 'Hz', times: 1, step: undefined } });
      win.fit({ x: [-far, far], y: [0.62 * s.f, 1.62 * s.f] });
      win.face(ctx);
      const path = (g) => Array.from({ length: 101 }, (_, i) => { const u = far * (i / 50 - 1); return [win.X(u), win.Y(g(u)), 0.05]; }).filter((p) => p[1] <= win.at.y[1] + 0.02 && p[1] >= win.at.y[0]);
      h.main.draw(path(src2)); h.other.draw(path(ear2)); h.level.draw(...dash(s.f));
      h.dot.position.set(win.X(s[h.moves]), max(win.at.y[0], min(win.at.y[1], win.Y(c.fObs))), 0.1);
      stage.say(tags.main, 'the horn moves'); stage.say(tags.other, 'you move');
      tags.main.position.set(win.X(0.72 * far) - 0.95, min(win.at.y[1] - 0.1, win.Y(src2(0.72 * far)) + 0.12), 0);
      tags.other.position.set(win.X(0.85 * far) + 0.1, win.Y(ear2(0.85 * far)) - 0.42, 0);
      stage.show(tags.main, true); stage.show(tags.other, true); stage.show(tags.sent, true);
    }
    stage.say(tags.sent, `sent: ${fmt(s.f, 4)} Hz`);
    tags.sent.position.set(win.at.x[0] + 0.75, win.Y(s.f) + 0.2, 0);
    stage.say(tags.hint, pass ? 'Drag yourself nearer the track' : shock ? 'Drag the dot to change the Mach number' : 'Drag the dot to change the speed');
    tags.hint.position.set(0.9, 4.0, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law(state) {
    if (state?.kind === 'shock') return [String.raw`\sin\theta = v/v_s`];
    return [String.raw`f' = f\dfrac{v \pm v_o}{v \mp v_s}`, String.raw`v_s,\ v_o > 0\ \mathrm{toward\ each\ other}`];
  },
  readoutCells(state, computed) {
    if (computed.supersonic) {
      return [
        ['Mach', fmt(computed.M)],
        ['Cone angle', `${fmt(computed.theta / DEG)}°`],
        ['Source speed', `${fmt(state.vs)} m/s`],
        ['Sound speed', `${fmt(state.v)} m/s`],
      ];
    }
    const rows = [['Heard', `${fmt(computed.fObs)} Hz`], ['Shift', `${fmt(computed.shift)} Hz`], ['Sent', `${fmt(state.f)} Hz`]];
    if (passing(state)) rows.push(['Speed along the line to you', `${fmt(computed.vsLine)} m/s`]);
    if (abs(state.vs) < 0.5) return [...rows, ['Your speed', `${fmt(state.vo)} m/s`], ['Speed of sound', `${fmt(state.v)} m/s`]];
    return [...rows, ['Rise, coming straight at you', `${fmt(computed.rise)} Hz`], ['Drop, going straight away', `${fmt(computed.drop)} Hz`]];
  },
  coach(state, computed) {
    if (computed.supersonic) {
      return {
        title: 'A shock cone',
        body: [
          String.raw`The source is at Mach ${fmt(computed.M)}. The half-angle satisfies $\sin\theta = 1/M$, so $\theta = ${fmt(computed.theta / DEG)}^{\circ}$.`,
          'The jet is ahead of every crest it has made. They pile up along the cone. The boom is this cone sweeping over a listener, not the moment the jet first passes Mach 1.',
        ],
      };
    }
    if (passing(state)) {
      return {
        title: 'The pitch slides as it passes',
        body: [
          String.raw`Only the part of the velocity aimed at you shifts the pitch. Far up the track that is nearly all of it, and you hear close to $${fmt(computed.fin)}$ Hz. Far down the track you hear close to $${fmt(computed.fout)}$ Hz. Beside you it is zero, and you hear the horn's own note.`,
          'Stand nearer the track and the slide from high to low is quicker. <b>What the model leaves out.</b> The horn is a point, the ground does not reflect, and there is no wind.',
        ],
      };
    }
    const you = abs(state.vo) > 1 && abs(state.vs) < 1;
    return {
      title: you ? 'You move' : state.vs < 0 ? 'The horn goes away' : 'The horn comes at you',
      body: [
        String.raw`You hear $${fmt(computed.fObs)}$ Hz, a shift of $${fmt(computed.shift)}$ Hz from $${fmt(state.f)}$ Hz. `
          + (you ? '' : String.raw` At this speed a horn is $${fmt(computed.rise)}$ Hz high as it comes and $${fmt(computed.drop)}$ Hz low as it goes. The rise is the larger.`),
        you
          ? 'You meet the crests sooner, but they are as far apart as before. That uses the numerator, v + vo. It is less of a rise than the horn coming at you.'
          : 'A moving horn changes the crests themselves. They are closer together ahead of it and farther apart behind. A positive speed points toward you and shrinks the denominator.',
      ],
    };
  },
});
