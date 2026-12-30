/**
 * Shows that pressure depends on depth and not on the width of the container, that it pushes the same from
 * every side, and that two still liquids share one pressure where they meet.
 *
 * The closed form is p = ρgh. The check sums thin slices of the column and of the wall.
 *
 * Dam numbers: OpenStax University Physics Vol. 1 §14.1, "What Force Must a Dam Withstand?"
 * (500 m wide, 80.0 m deep).
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import {
  columnPressure, gaugePressure, uTubeHeight, wallForce, wallForceSlices,
} from '@flux/subjects/mechanics/fluids.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { ladder, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createFace, createPerson, paint, v3 } from '../scene/bodies.js';
import { defineScene, markClock, shortUnit } from '../scene/lab.js';
import { fmt } from './define.js';

const { max, min, round } = Math;

const base = { rho: 1000, depth: 80, width: 500, rho1: 1000, rho2: 800, h2: 0.2, probe: 0.5 };
const scenarios = [
  { ...base, id: 'dam', short: 'A dam', name: 'A dam, 500 m by 80.0 m' },
  { ...base, id: 'wide', short: 'Twice as wide', name: 'Same depth, twice the width', width: 1000 },
  { ...base, id: 'utube', short: 'U-tube', name: 'Two liquids in an open U-tube', probe: 1 },
];
const tube = (s) => s.scenarioId === 'utube';

function closed(state) {
  const wall = wallForce(state.rho, state.depth, state.width, G);
  const { h1, diff } = uTubeHeight(state.rho1, state.rho2, state.h2);
  return { p: wall.p, F: wall.F, pBottom: gaugePressure(state.rho, state.depth, G), h1, diff, meet: gaugePressure(state.rho2, state.h2, G) };
}

/** The diver goes down from the surface to the bottom. A setup stops where it puts the diver. */
const time = markClock({ key: 'probe', end: () => 1, watch: 6 });

const FLOOR = 0.35;
const TALL = 3.2;
const LEFT = -3.75;
const WALL = -0.45;
const VIEW = { y: -3.25, tall: 2.25, left: -3.3 };
/** Widths the lower picture can hold. Twice the width looks twice as wide. */
const spread = (w) => [5, 30, 200, 1200].find((q) => w <= q) ?? ladder(w);
const ROWS = 8;
const TUBE = { a: -3.3, b: -1.45, half: 0.28, foot: -2.9, meet: -0.6 };

function build(ctx) {
  const stage = createStage(ctx);
  const dam = stage.add(new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [0, TALL + 0.35], [0.22, TALL + 0.35], [0.62, 0]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.5, bevelEnabled: false }), paint(0x8f8a84)));
  dam.position.set(WALL, FLOOR, -0.25);
  const top = stage.bead(0.09, M.blue, false);
  const side = stage.bead(0.09, M.white, false);
  const diver = createPerson(stage, { pose: 'spread', color: 0xc08a3e });
  const face = (color, opacity, n = 4) => createFace(stage, { color, opacity, n, answer: false });
  const line = (color, o = {}) => createLines(stage, { color, width: 3.4, opacity: 1, answer: true, most: 8, ...o });
  return {
    stage, dam, top, side, diver, hold: { top: grip(top, 0.4), side: grip(side, 0.4), diver: grip(diver.o, 0.5) },
    water: face(M.blue, 0.3), bands: Array.from({ length: 10 }, () => face(M.blue, 0.2)),
    ground: createLines(stage, { width: 2, opacity: 0.6, most: 8 }), dims: createLines(stage, { width: 1.4, opacity: 0.45, most: 12 }), skin: createLines(stage, { color: M.blue, width: 2.4, opacity: 0.9, most: 4 }),
    push: Array.from({ length: ROWS }, () => stage.force(M.yellow, CSS.yellow, 3)), all: Array.from({ length: 4 }, () => stage.force(M.yellow, CSS.yellow, 3)),
    glass: createLines(stage, { width: 2.6, opacity: 0.75, most: 24 }), heavy: [face(M.blue, 0.42), face(M.blue, 0.42), face(M.blue, 0.42)], light: face(M.yellow, 0.36), beads: [stage.bead(0.1, M.white), stage.bead(0.1, M.white)], level: createLines(stage, { width: 1.4, opacity: 0.5, most: 40 }),
    win: createWindow(stage, { x: { name: 'gauge pressure', unit: 'kPa', times: 1e-3, at: [1.05, 3.55], n: 3, secret: true }, y: { name: 'height', unit: 'm', at: [FLOOR, FLOOR + TALL], n: 5 } }),
    area: createFace(stage, { color: M.blue, opacity: 0.22, n: 3 }), lines: [line(M.blue), line(M.yellow)], dots: [stage.bead(0.1, M.yellow), stage.bead(0.1, M.yellow)],
    tags: {
      depth: stage.tag('', { cls: 'part', rank: 7, given: true }), here: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 8, answer: true }), wide: stage.tag('', { cls: 'part', rank: 7, given: true }), force: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
      seen: stage.tag('the wall, seen from the water', { cls: 'part', rank: 5 }), one: stage.tag('', { cls: 'part', color: CSS.blue, rank: 7, given: true }), two: stage.tag('', { cls: 'part', color: CSS.yellow, rank: 7, given: true }), same: stage.tag('one pressure along the dashed level', { cls: 'part', rank: 6, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'pressure-depth', exam: 'u10', title: 'Pressure and depth', scenarios,
  hint: 'Pressure is ρgh. A wider lake at the same depth pushes no harder per square meter. The force on the wall does grow, because there is more wall.',
  scene: {
    views: { front: { label: 'Front', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4, h: 4.05 } },
    hand: {
      parts: (h) => [{ grip: h.hold.diver, axis: 'y', key: 'probe' }, { grip: h.hold.top, axis: 'y', key: 'depth' }, { grip: h.hold.side, axis: 'x', key: 'width' }],
      down(s, h) { take(s, h); Object.assign(s.run, { goal: null, mark: null }); },
      move(s, h, at, { key }) {
        const { K, foot, KW, full } = h.fit;
        if (key === 'probe') s.probe = min(1, max(0, (foot + K * s.depth - at) / (K * s.depth)));
        else if (key === 'width') s.width = min(full, max(full / 24, Number(((at - VIEW.left) / KW).toPrecision(2))));
        else if (tube(s)) s.h2 = max(0.01, round(((at - foot) / K) * 200) / 200);
        else s.depth = min(120, max(0.3, Number(((at - foot) / K).toPrecision(2))));
      },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['depth', 'Depth of the water (m)', [5, 120, 1], CSS.blue],
    ['width', 'Width of the wall (m)', [50, 1000, 10]],
    ['rho', 'Density of the liquid (kg/m³)', [500, 14000, 10]],
    ['h2', 'Height of the light liquid (m)', [0.05, 0.6, 0.005], CSS.yellow],
    ['rho2', 'Density of the light liquid (kg/m³)', [500, 1000, 10], CSS.yellow],
    ['rho1', 'Density of the heavy liquid (kg/m³)', [1000, 14000, 10], CSS.blue],
    ['probe', 'How far down to look (1 is the bottom)', [0, 1, 0.01]],
  ],
  hidden: (s, key) => (tube(s) ? ['depth', 'width', 'rho'] : ['h2', 'rho1', 'rho2']).includes(key),
  set(s, key, x) { if (key === 'probe') Object.assign(s.run, { playing: false, goal: null, mark: null }); s[key] = x; },
  ...time,
  predictions: [
    {
      id: 'depth-width',
      scenario: 'dam',
      ask: 'Double the width of the dam and leave the depth alone. What happens to the average pressure, and to the force on the dam?',
      apply(s) { s.width *= 2; },
      watch: [
        { id: 'p', label: 'the average pressure', get: (c) => c.p },
        { id: 'F', label: 'the force', get: (c) => c.F },
      ],
      mode: 'factor',
      factors: [4, 2, 1, 0.5],
      expect: { p: 1, F: 2 },
      why: 'Pressure depends on depth, not on width. The force is pressure times area, and the area did double, so the force doubles.',
    },
    {
      id: 'depth-double',
      scenario: 'dam',
      ask: 'Double the water depth and leave the width alone. What happens to the average pressure, and to the force?',
      apply(s) { s.depth *= 2; },
      watch: [
        { id: 'p', label: 'the average pressure', get: (c) => c.p },
        { id: 'F', label: 'the force', get: (c) => c.F },
      ],
      mode: 'factor',
      factors: [4, 2, 1, 0.5],
      expect: { p: 2, F: 4 },
      why: 'Average pressure is ρg times half the depth, so it doubles. The wetted area also doubles, and the force is the product, so the force is multiplied by 4.',
    },
    {
      id: 'depth-utube',
      scenario: 'utube',
      ask: 'Double the height of the light liquid. What happens to the gap between the two surfaces?',
      apply(s) { s.h2 *= 2; },
      watch: [{ id: 'diff', label: 'the gap between the surfaces', get: (c) => c.diff }],
      mode: 'factor',
      factors: [4, 2, 1, 0.5],
      expect: { diff: 2 },
      why: 'The heavier column must rise until ρ₁h₁ = ρ₂h₂, so both heights double. The gap is their difference, so it doubles too.',
    },
  ],
  recompute(state, computed) {
    state.depth = Math.max(state.depth, 0.1);
    state.width = Math.max(state.width, 1);
    state.rho1 = Math.max(state.rho1, 1);
    Object.assign(computed, closed(state));
  },
  second(state) {
    const h1 = state.h2 * state.rho2 / state.rho1;
    return {
      p: columnPressure(state.rho, state.depth / 2, G),
      F: wallForceSlices(state.rho, state.depth, state.width, G),
      pBottom: columnPressure(state.rho, state.depth, G),
      h1,
      diff: state.h2 - h1,
      meet: columnPressure(state.rho1, h1, G),
    };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const isTube = tube(s);
    const rect = (f, x0, y0, x1, y1, z = 0) => { f.o.visible = x1 > x0 && y1 > y0; f.draw([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]); };
    for (const o of [h.dam, h.diver.o, h.side, h.water.o, ...h.bands.map((b) => b.o)]) o.visible = !isTube;
    for (const o of [...h.heavy, h.light]) o.o.visible = isTube;
    for (const o of h.beads) o.visible = isTube;
    for (const o of [tags.depth, tags.wide, tags.force, tags.seen, tags.here]) stage.show(o, !isTube);
    for (const o of [tags.one, tags.two, tags.same]) stage.show(o, isTube);
    h.hold.side.visible = h.side.visible = !isTube && !ctx.blind;
    h.top.visible = h.hold.top.visible = !ctx.blind;
    h.hold.diver.visible = !isTube;
    h.dots[1].visible = isTube;
    h.area.o.visible = !isTube;
    const y0 = isTube ? TUBE.foot : FLOOR;
    if (win.at.y[0] !== y0) { win.at.y = [y0, FLOOR + TALL]; win.label({ y: { name: isTube ? 'height above the meeting level' : 'height' } }); }

    if (isTube) {
      if (!h.held) h.fit = { K: 3.0 / ladder(1.05 * max(s.h2, c.h1)), foot: TUBE.meet };
      const { K } = h.fit;
      const { a, b, half, foot, meet } = TUBE;
      const w = half;
      const [ya, yb] = [meet + K * c.h1, meet + K * s.h2];
      rect(h.heavy[0], a - w, foot, a + w, ya); rect(h.heavy[1], a + w, foot, b - w, foot + 2 * w); rect(h.heavy[2], b - w, foot, b + w, meet);
      rect(h.light, b - w, meet, b + w, yb);
      const lip = FLOOR + TALL + 0.1;
      h.glass.draw([[a - w, lip], [a - w, foot], [b + w, foot], [b + w, lip]], [[a + w, lip], [a + w, foot + 2 * w], [b - w, foot + 2 * w], [b - w, lip]]);
      h.ground.draw(); h.skin.draw(); h.push.forEach((f) => f.hide()); h.all.forEach((f) => f.hide()); h.lines[0].o.visible = true;
      h.level.draw(...Array.from({ length: 12 }, (_, i) => [[a - w - 0.25 + i * 0.26, meet], [a - w - 0.13 + i * 0.26, meet]]));
      h.top.position.set(b, yb, 0.3);
      h.dims.draw([[b + w + 0.2, meet], [b + w + 0.2, yb]], [[a - w - 0.15, meet], [a - w - 0.15, ya]]);
      stage.say(tags.two, `h₂ = ${fmt(s.h2, 3)} m`); stage.say(tags.one, ctx.blind ? 'h₁' : `h₁ = ${fmt(c.h1, 3)} m`);
      tags.two.position.set(b + w + 0.72, (meet + yb) / 2, 0); tags.one.position.set((a + b) / 2, max(meet + 0.35, (meet + ya) / 2), 0);
      tags.same.position.set((a + b) / 2, foot - 0.3, 0);

      const { unit, times } = shortUnit(1.3 * c.meet, 'Pa');
      win.label({ x: { unit, times } });
      const [lo, hi] = [(foot - meet) / K, (FLOOR + TALL - meet) / K];
      const deep = gaugePressure(s.rho1, -lo, G) + c.meet;
      win.fit({ x: [0, 1.08 * deep], y: [lo, hi] });
      win.face(ctx);
      const at = (p, y) => [win.X(p), win.Y(y), 0.06];
      h.lines[0].draw([at(0, hi), at(0, c.h1), at(deep, lo)]);
      h.lines[1].draw([at(0, s.h2), at(c.meet, 0)]);
      // Two beads go down side by side, one in each arm. Below the meeting level they read the same.
      const from = max(s.h2, c.h1);
      const y = from + (0.6 * lo - from) * (ctx.blind ? 0 : s.probe);
      const p1 = y > c.h1 ? 0 : (c.h1 - y) * s.rho1 * G;
      const p2 = y > s.h2 ? 0 : y > 0 ? (s.h2 - y) * s.rho2 * G : c.meet - y * s.rho1 * G;
      [[a, p1], [b, p2]].forEach(([x, p], i) => { h.beads[i].position.set(x, meet + K * y, 0.35); h.dots[i].position.set(...at(p, y).slice(0, 2), 0.1); });
      stage.say(tags.hint, 'Drag the top of the light liquid');
      tags.hint.position.set(-2.2, 3.98, 0);
      stage.show(tags.hint, h.offered && !ctx.blind);
      return [];
    }

    if (!h.held) h.fit = { K: TALL / ladder(1.05 * s.depth), foot: FLOOR, full: spread(s.width) };
    const { K, full } = h.fit;
    const KW = (h.fit.KW = 6.6 / full);
    const surface = FLOOR + K * s.depth;
    h.glass.draw(); h.level.draw();
    rect(h.water, LEFT, FLOOR, WALL, surface, 0.12);
    h.skin.draw([[LEFT, surface, 0.15], [WALL, surface, 0.15]]);
    h.ground.draw([[LEFT, FLOOR], [0.35, FLOOR]]);
    h.top.position.set(LEFT + 0.45, surface, 0.3);
    const p = c.pBottom * s.probe;
    const long = 1.15;
    h.push.forEach((f, i) => {
      const y = surface - ((i + 0.5) / ROWS) * K * s.depth;
      const L = long * ((i + 0.5) / ROWS);
      f.set(v3(WALL - L, y, 0.3), v3(1, 0, 0), L, '', null);
    });
    const [dx, dy] = [-2.55, surface - K * s.depth * s.probe];
    h.diver.place(dx, dy, 0, 0.62);
    h.diver.o.position.z = 0.25;
    const size = 0.16 + 0.5 * s.probe;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([ex, ey], i) => { const gap = ex ? 0.36 : 0.16; const L = s.probe > 0.01 ? size : 0; h.all[i].set(v3(dx - ex * (gap + L), dy - ey * (gap + L), 0.4), v3(ex, ey, 0), L, '', null); });
    stage.say(tags.here, `${fmt(p, 3)} Pa here`);
    tags.here.position.set(dx, min(FLOOR + TALL + 0.35, dy + 0.42 + size), 0);
    stage.say(tags.depth, `${fmt(s.depth, 3)} m deep`);
    h.dims.draw([[LEFT + 0.12, FLOOR], [LEFT + 0.12, surface]], ...[0, 1].map((i) => [[VIEW.left + i * s.width * KW, VIEW.y - 0.08], [VIEW.left + i * s.width * KW, VIEW.y - 0.28]]), [[VIEW.left, VIEW.y - 0.18], [VIEW.left + s.width * KW, VIEW.y - 0.18]]);
    tags.depth.position.set(LEFT + 0.85, FLOOR - 0.24, 0);

    // The same wall face on. Each strip is one depth, so its shade is its pressure.
    const KV = VIEW.tall / (TALL / K);
    const x1 = VIEW.left + s.width * KW;
    const n = h.bands.length;
    h.bands.forEach((b, i) => { const [a, z] = [i / n, (i + 1) / n].map((f) => VIEW.y + f * KV * s.depth); rect(b, VIEW.left, a, x1, z); b.o.material.opacity = 0.1 + (0.55 * (n - i - 0.5)) / n; });
    h.side.position.set(x1, VIEW.y + (KV * s.depth) / 2, 0.3);
    stage.say(tags.wide, `${fmt(s.width, 3)} m wide`);
    tags.wide.position.set((VIEW.left + x1) / 2, VIEW.y - 0.4, 0);
    stage.say(tags.force, `F = ${fmt(c.F, 3)} N`);
    tags.force.position.set(max(VIEW.left + 0.9, (VIEW.left + x1) / 2), VIEW.y + (KV * s.depth) / 3, 0);
    tags.seen.position.set(-2.1, VIEW.y + KV * s.depth + 0.22, 0);

    const { unit, times } = shortUnit(c.pBottom, 'Pa');
    win.label({ x: { unit, times } });
    win.fit({ x: [0, 1.15 * c.pBottom], y: [0, TALL / K] });
    win.face(ctx);
    const at = (q, y) => [win.X(q), win.Y(y), 0.05];
    h.lines[0].draw([at(0, s.depth), at(c.pBottom, 0)]);
    h.lines[1].draw();
    h.area.draw([at(0, 0), at(c.pBottom, 0), at(0, s.depth)]);
    h.dots[0].position.set(win.X(p), win.Y(s.depth * (1 - s.probe)), 0.1);
    stage.say(tags.hint, 'Drag the diver, the surface, or the edge of the wall');
    tags.hint.position.set(-0.6, 4.0, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law() {
    return [String.raw`p = \rho g h`, String.raw`\rho_1 h_1 = \rho_2 h_2`];
  },
  readoutCells(state, computed) {
    if (tube(state)) {
      return [
        ['Heavy column', `${fmt(computed.h1)} m`],
        ['Gap between surfaces', `${fmt(computed.diff)} m`],
        ['Light column', `${fmt(state.h2)} m`],
        ['Pressure where they meet', `${fmt(computed.meet)} Pa`],
      ];
    }
    return [
      ['Average pressure', `${fmt(computed.p)} Pa`],
      ['Force on the wall', `${fmt(computed.F)} N`],
      ['Pressure at the bottom', `${fmt(computed.pBottom)} Pa`],
      ['Pressure at the diver', `${fmt(computed.pBottom * state.probe)} Pa`],
    ];
  },
  coach(state, computed) {
    if (tube(state)) {
      return {
        title: 'The two arms meet at one pressure',
        body: [
          String.raw`The lighter column stands $${fmt(state.h2)}$ m above the interface. The heavier column stands $${fmt(computed.h1)}$ m. The difference is $${fmt(computed.diff)}$ m. The products $\rho h$ match, so the pressures match.`,
          'Below the interface the liquid is the same in both arms, so equal heights have equal pressure. Above it the liquids differ, and so do the pressures.',
        ],
      };
    }
    return {
      title: 'Depth sets the pressure',
      body: [
        String.raw`At half the depth the pressure is $${fmt(computed.p)}$ Pa. At the bottom it is twice that, $${fmt(computed.pBottom)}$ Pa. The wall feels $${fmt(computed.F)}$ N. Widening the reservoir does not change the pressure.`,
        'The water pushes on the diver from every side with the same pressure. All of these are gauge pressures. The air above adds the same amount on both sides of the wall.',
      ],
    };
  },
});
