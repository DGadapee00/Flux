/**
 * Shows that equal times sweep equal areas, and that the period follows the semi-major axis
 * alone: T² ∝ a³.
 *
 * The area and the arc come from the Kepler solution. The check integrates the area with RK4
 * and measures the arc as a chain of chords.
 */
import {
  GRAV, circularOrbitPeriod, eccentricFromMean, eccentricFromTrue, ellipseRadius,
  semiMajorAxis, sweptArea, trueFromEccentric, wedgeArc, wedgeArcChord, wedgeArea,
} from '@flux/subjects/mechanics/gravitation.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { clock } from '@flux/shells/scene/clock.js';
import { WHITE, createArea, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { paint, v3 } from '../scene/bodies.js';
import { defineScene, fmtTime } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, atan2, cos, floor, hypot, max, min, round, sin, sqrt } = Math;
const YEAR = 365 * 24 * 3600;
const AU = 1.5e11;
const SUN = 2.0e30;
const halleyA = semiMajorAxis(SUN, 75.3 * YEAR);
const halleyE = 1 - (0.586 * AU) / halleyA;

const base = { M: SUN, a: AU, e: 0.6, nu0: 180, frac: 0.08, t: 0 };
const scenarios = [
  { ...base, id: 'wedge', short: 'From far', name: 'An ellipse, wedge starting at aphelion' },
  { ...base, id: 'peri', short: 'From near', name: 'The same wedge starting at perihelion', nu0: 0 },
  { ...base, id: 'halley', short: 'Halley', name: 'Halley’s comet: 75.3 yr, perihelion 0.586 AU', a: halleyA, e: halleyE, nu0: 0, frac: 0.04 },
];

function nuOf(state) {
  return (state.nu0 * Math.PI) / 180;
}

function closed(state) {
  const nu = nuOf(state);
  return {
    a: state.a,
    T: circularOrbitPeriod(state.M, state.a),
    area: wedgeArea(state.a, state.e, state.frac),
    arc: wedgeArc(state.a, state.e, nu, state.frac),
    peri: ellipseRadius(state.a, state.e, 0),
    aph: ellipseRadius(state.a, state.e, Math.PI),
    b: state.a * Math.sqrt(1 - state.e * state.e),
  };
}

/** Where the body is a fraction `f` of a period after the wedge starts: distance and angle from perihelion. */
function place(s, f) {
  const E0 = eccentricFromTrue(nuOf(s), s.e);
  const nu = trueFromEccentric(eccentricFromMean(E0 - s.e * sin(E0) + 2 * PI * f, s.e), s.e);
  return { nu, r: ellipseRadius(s.a, s.e, nu) };
}
const time = clock({ end: (s) => circularOrbitPeriod(s.M, s.a), watch: 11 });

/** Planets of the Sun, in units of 1.5×10¹¹ m and years of 365 days. NASA planetary fact sheet, rounded. */
const PLANETS = [['Mercury', 0.386, 0.241], ['Venus', 0.721, 0.616], ['Earth', 0.997, 1.0], ['Mars', 1.52, 1.88], ['Jupiter', 5.19, 11.9], ['Saturn', 9.55, 29.4], ['Uranus', 19.1, 83.8], ['Neptune', 30.2, 164]];
const MOST = 50;
const FRAME = { x: [-3.6, 3.5], y: [-0.55, 3.55] };

function build(ctx) {
  const stage = createStage(ctx);
  const star = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.19, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffd98a })));
  const body = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 28, 18), paint(0x7fb2d6)));
  const knob = (color) => stage.bead(0.1, color, false);
  const [begin, side, axis] = [knob(M.teal), knob(M.yellow), knob(M.yellow)];
  const line = (color, o = {}) => createLines(stage, { color, width: 2.6, opacity: 1, answer: true, most: 130, ...o });
  return {
    stage, star, body, begin, side, axis, start: grip(begin, 0.4), squash: grip(side, 0.4), grow: grip(axis, 0.45),
    wedges: Array.from({ length: MOST }, (_, i) => createArea(stage, { n: 24, color: i % 2 ? 0x3f8f7c : M.teal, opacity: i % 2 ? 0.34 : 0.5, answer: false })),
    path: createLines(stage, { width: 2.2, opacity: 0.6, most: 180 }), spokes: createLines(stage, { width: 1.4, opacity: 0.6, most: 8 }), v: stage.force(M.white, WHITE, 8),
    win: createWindow(stage, { x: { name: 'semi-major axis a', unit: 'AU', times: 1 / AU, at: [-2.9, 3.3], n: 7, secret: true }, y: { name: 'T', unit: 'years', times: 1 / YEAR, at: [-3.35, -1.65], n: 4, secret: true } }),
    curve: line(M.yellow, { width: 3.2 }), planets: PLANETS.map(([name]) => ({ o: stage.bead(0.055, M.white), tag: stage.tag(name, { cls: 'part', rank: 3, answer: true }) })),
    drop: line(M.white, { width: 1.4, opacity: 0.45 }),
    tags: {
      near: stage.tag('', { cls: 'part', rank: 6, answer: true }), far: stage.tag('', { cls: 'part', rank: 6, answer: true }), clock: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }), area: stage.tag('', { cls: 'part', color: CSS.teal, rank: 8, answer: true }),
      T: stage.tag('', { cls: 'part', color: CSS.yellow, rank: 8, answer: true }), hint: stage.tag('Drag the wedge, the side, or the dot below', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'kepler', exam: 'u9', title: "Kepler's laws", scenarios,
  hint: 'Equal times sweep equal areas. The period depends on the semi-major axis, not on how stretched the ellipse is.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.1, 0], w: 4.1, h: 4.15 } },
    hand: {
      parts: (h) => [{ grip: h.start, axis: 'xy', key: 'nu0' }, { grip: h.squash, axis: 'y', key: 'e' }, { grip: h.grow, axis: 'x', key: 'a' }],
      down(s, h) { take(s, h); s.t = 0; },
      move(s, h, at, { key }) {
        const { K, C } = h.fit;
        if (key === 'a') { s.a = max(0.05 * h.win.range.x[1], Number(h.win.inv('x', min(3.3, at)).toPrecision(3))); return; }
        if (key === 'e') { const b = min(1, max(0.3, (at - C[1]) / (K * s.a))); s.e = round(sqrt(max(0, 1 - b * b)) * 100) / 100; return; }
        s.nu0 = round((atan2(at.y - h.sun[1], at.x - h.sun[0]) * 180) / PI + 360) % 360;
      },
      up(s, h) { h.held = false; s.t = 0; time.pace(s); s.run.playing = true; },
    },
  },
  get: (s, key) => (['a', 'M'].includes(key) ? Math.log10(s[key]) : s[key]),
  sliders: [
    ['a', 'Semi-major axis (AU)', [7, 12.7, 0.001], CSS.yellow, [10, AU]],
    ['e', 'Eccentricity', [0, 0.95, 0.01]],
    ['nu0', 'Wedge starts at (degrees from perihelion)', [0, 359, 1], CSS.teal],
    ['frac', 'Wedge, as a fraction of the period', [0.02, 0.2, 0.01], CSS.teal],
    ['M', 'Mass of the star (Suns)', [23, 30.5, 0.001], '', [10, SUN]],
  ],
  set(s, key, x) { s[key] = ['a', 'M'].includes(key) ? 10 ** x : x; time.pace(s); s.t = min(s.t, time.end(s)); },
  ...time,
  predictions: [
    {
      id: 'kepler-axis',
      scenario: 'wedge',
      ask: 'Double the semi-major axis and leave the eccentricity alone. What happens to the period?',
      apply(s) { s.a *= 2; },
      watch: [{ id: 'T', label: 'the period', get: (c) => c.T }],
      mode: 'factor',
      factors: [2.828, 2, 1, 0.707, 0.5],
      expect: { T: 2.828 },
      why: 'T² = (4π² / GM) a³. Doubling a multiplies T by 2^(3/2), which is 2.828. The eccentricity does not enter.',
    },
    {
      id: 'kepler-mass',
      scenario: 'wedge',
      ask: 'Double the central mass and leave the ellipse alone. What happens to the period?',
      apply(s) { s.M *= 2; },
      watch: [{ id: 'T', label: 'the period', get: (c) => c.T }],
      mode: 'factor',
      factors: [2.828, 2, 1, 0.707, 0.5],
      expect: { T: 0.707 },
      why: 'The period scales as 1/√M. Doubling the central mass divides the period by √2, which is 0.707.',
    },
    {
      id: 'kepler-arc',
      scenario: 'wedge',
      ask: 'Move the same time wedge from aphelion to perihelion. What happens to the arc length and to the area?',
      apply(s) { s.nu0 = 0; },
      watch: [
        { id: 'arc', label: 'the arc length', get: (c) => c.arc },
        { id: 'area', label: 'the area', get: (c) => c.area, mode: 'dir' },
      ],
      mode: 'dir',
      expect: { arc: 'bigger', area: 'same' },
      why: 'The area of an equal-time wedge does not depend on where it sits. Near perihelion the body is faster, so the same area is a longer arc.',
    },
  ],
  recompute(state, computed) {
    state.e = Math.min(0.98, Math.max(0, state.e));
    state.frac = Math.min(0.25, Math.max(0.01, state.frac));
    state.a = Math.max(state.a, 1);
    Object.assign(computed, closed(state));
  },
  second(state) {
    const mu = GRAV * state.M;
    const nu = nuOf(state);
    const steps = state.e > 0.9 ? 12000 : 6000;
    return {
      a: state.a,
      T: 2 * Math.PI * state.a * Math.sqrt(state.a / mu),
      area: sweptArea(state.M, state.a, state.e, nu, state.frac, steps),
      arc: wedgeArcChord(state.a, state.e, nu, state.frac),
      peri: state.a * (1 - state.e),
      aph: state.a * (1 + state.e),
      b: state.a * Math.sqrt(1 - state.e * state.e),
    };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const f = ctx.blind || h.held ? 0 : min(1, s.t / c.T);
    if (!h.held) {
      const K = min((FRAME.x[1] - FRAME.x[0]) / (2 * s.a), (FRAME.y[1] - FRAME.y[0]) / (2 * s.a * sqrt(1 - s.e * s.e)));
      h.fit = { K, C: [(FRAME.x[0] + FRAME.x[1]) / 2, (FRAME.y[0] + FRAME.y[1]) / 2] };
    }
    // The size follows the hand while the axis is dragged on the graph below, so the ellipse keeps its frame.
    const { C } = h.fit;
    const K = min(h.fit.K, 3.6 / s.a);
    const sun = [C[0] + K * s.a * s.e, C[1]];
    h.sun = sun;
    const at = ({ r, nu }, z = 0.1) => [sun[0] + K * r * cos(nu), sun[1] + K * r * sin(nu), z];
    h.star.position.set(...sun, 0.2);
    h.path.draw(Array.from({ length: 145 }, (_, i) => { const q = (2 * PI * i) / 144; return [C[0] + K * s.a * cos(q), C[1] + K * c.b * sin(q), 0.05]; }));
    // Equal steps of time, one after another. The first is whole from the start, so there is something to compare with.
    const whole = floor(1 / s.frac + 1e-9);
    h.wedges.forEach((w, i) => {
      const from = i * s.frac;
      const to = min(from + s.frac, i === 0 ? 1 : f);
      w.mesh.visible = i < whole && to > from;
      if (!w.mesh.visible) return;
      const rim = Array.from({ length: 25 }, (_, k) => at(place(s, from + ((to - from) * k) / 24)));
      const pos = w.mesh.geometry.attributes.position;
      for (let k = 0; k <= 24; k += 1) { pos.setXYZ(2 * k, sun[0], sun[1], 0.02); pos.setXYZ(2 * k + 1, rim[k][0], rim[k][1], 0.02); }
      pos.needsUpdate = true;
    });
    const now = place(s, f);
    const P = at(now, 0.4);
    h.body.position.set(...P);
    h.spokes.draw([[...sun, 0.08], P]);
    const ahead = at(place(s, f + 1e-4), 0.4);
    const go = v3(ahead[0] - P[0], ahead[1] - P[1], 0).normalize();
    const mu = GRAV * s.M;
    const speed = (r) => sqrt(mu * (2 / r - 1 / s.a));
    const v = speed(now.r);
    // Arrow lengths follow the square root of the speed, so the slow end of a stretched path still shows one.
    h.v.set(v3(...P), go, 1.35 * sqrt(v / speed(c.peri)), `${fmt(v / 1000, 3)} km/s`, v3(0.55 * go.y + (abs(go.x) > 0.8 ? 0 : 0.2), 0.3 * (now.nu > 0 ? 1 : -1), 0));
    const B = at(place(s, 0), 0.6);
    h.begin.position.set(...B);
    h.side.position.set(C[0], C[1] + K * c.b, 0.6);
    for (const o of [h.begin, h.side, h.axis]) o.visible = !ctx.blind;
    for (const o of [h.start, h.squash, h.grow]) o.visible = !ctx.blind;
    const au = (x) => (x > 0.01 * AU ? `${fmt(x / AU, 3)} AU` : `${fmt(x / 1000, 3)} km`);
    stage.say(tags.near, `near ${au(c.peri)}`); stage.say(tags.far, `far ${au(c.aph)}`);
    tags.near.position.set(C[0] + K * s.a - 0.1, C[1] - K * c.b - 0.3, 0); tags.far.position.set(C[0] - K * s.a + 0.35, C[1] - K * c.b - 0.3, 0);
    stage.show(tags.near, s.e > 0.005); stage.show(tags.far, s.e > 0.005);
    stage.say(tags.clock, `t = ${fmtTime(f * c.T)}`);
    tags.clock.position.set(-3.1, 3.95, 0);
    stage.show(tags.clock, !h.held && !ctx.blind);
    stage.say(tags.area, `each wedge: ${fmt(100 * s.frac, 3)}% of the period, ${fmt(c.area, 3)} m²`);
    tags.area.position.set(0.95, 3.95, 0);

    const out = 1.55 * s.a;
    const T = (a) => circularOrbitPeriod(s.M, a);
    const big = out > 0.02 * AU;
    const key = String(big);
    if (key !== h.unit) { h.unit = key; win.label({ x: big ? { unit: 'AU', times: 1 / AU } : { unit: 'km', times: 1e-3 } }); }
    const [unit, size] = [['years', YEAR], ['days', 86400], ['hours', 3600]].find(([, q]) => T(out) > 1.5 * q) || ['s', 1];
    if (unit !== h.clockUnit) { h.clockUnit = unit; win.label({ y: { unit, times: 1 / size } }); }
    if (!h.held) win.fit({ x: [0, out], y: [0, T(out)] });
    win.face(ctx);
    const put = (a, z = 0.05) => [win.X(a), min(win.at.y[1], win.Y(T(a))), z];
    h.curve.draw(Array.from({ length: 81 }, (_, i) => put((win.range.x[1] * i) / 80)));
    const D = put(s.a, 0.14);
    h.axis.position.set(D[0], ctx.blind ? win.at.y[0] : D[1], 0.14);
    h.drop.draw([[D[0], win.at.y[0], 0.04], D], [[win.at.x[0], D[1], 0.04], D]);
    stage.say(tags.T, `T = ${fmtTime(c.T)}`);
    tags.T.position.set(D[0] - 0.85, D[1] + 0.24, 0);
    const solar = abs(s.M / SUN - 1) < 0.03 && big;
    h.planets.forEach(({ o, tag }, i) => {
      const [, a, years] = PLANETS[i];
      const x = win.X(a * AU);
      const on = solar && a * AU < win.range.x[1] && x - win.at.x[0] > 0.25;
      o.visible = on;
      stage.show(tag, on);
      if (!on) return;
      o.position.set(x, win.Y(years * YEAR), 0.09);
      tag.position.set(x + 0.42, win.Y(years * YEAR) - 0.14, 0);
    });
    tags.hint.position.set(0, FRAME.y[0] - 0.42, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [{ object: h.body, r: 0.16 }];
  },
  law() {
    return [
      String.raw`T^{2} = \dfrac{4\pi^{2}}{GM}\, a^{3}`,
      String.raw`\dfrac{dA}{dt} = \dfrac{L}{2m}`,
    ];
  },
  readoutCells(state, computed) {
    return [
      ['Period', `${fmt(computed.T)} s`],
      ['Wedge area', `${fmt(computed.area)} m²`],
      ['Arc length', `${fmt(computed.arc)} m`],
      ['Perihelion', `${fmt(computed.peri)} m`],
      ['Aphelion', `${fmt(computed.aph)} m`],
      ['Semi-minor axis', `${fmt(computed.b)} m`],
    ];
  },
  coach(state, computed) {
    const years = computed.T / YEAR;
    return {
      title: 'Equal areas, one period',
      body: [
        String.raw`Every wedge lasts $${fmt(state.frac * 100, 3)}$% of the period and has the same area, $${fmt(computed.area)}$ m². Near the star the wedge is short and wide. Far from it the wedge is long and thin.`,
        String.raw`The period is $${fmt(years, 4)}$ years. Stretching the ellipse at fixed semi-major axis leaves that period alone and changes the arc.`,
      ],
    };
  },
});
