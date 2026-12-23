/**
 * Shows where a hanging joint goes. Statics gives the pull in two bars, the pull gives each stretch, and the joint
 * goes to the one place where both stretched bars still meet. Spread the bars and each must pull harder for the same
 * load. Add a third and statics runs out: the joint's own drop then decides who carries what.
 *
 * compute() finds the pull and the drop from the two hand rules, N = P/(2 cos θ) and N = P/(1 + 2 cos³θ), or from the
 * bracket's right triangle. verify() knows only the bars' stiffness: it solves the joint's displacement from K d = P
 * and reads the pulls from it, and checks that the load's work is the energy stored.
 *
 * The rope is 1/2 in 6×19 wire rope from the Caltrans Falsework Manual, Appendix D, Example 18: 0.118 in² of metal
 * and E = 12.2×10⁶ psi. The loads, lengths and angles are assumed.
 */
import { M_PER_FT, M_PER_IN, N_PER_LBF, PA_PER_PSI } from '@flux/subjects/convert.js';
import { pinJoint, threeBar } from '@flux/subjects/mechanics/deformation.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { steady } from '@flux/shells/scene/number.js';
import { CSS, M, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { ladder, take } from '@flux/shells/scene/parts.js';
import { createLoad, createPlate, sign } from '../scene/solid.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { ROPE_A_IN2, ROPE_E_PSI } from '../data/rope.js';
import { fig } from '../ui/format.js';

const { abs, atan2, cos, hypot, max, min, round, sin, tan, PI } = Math;
const DEG = PI / 180;
const LBF = N_PER_LBF;
const IN = M_PER_IN;
const KSI = 1e3 * PA_PER_PSI;

const rope = { kind: 'hang', us: true, P: 2000 * LBF, H: 4 * M_PER_FT, theta: 30, mid: false, A: ROPE_A_IN2 * IN * IN, E: ROPE_E_PSI * PA_PER_PSI, sY: 0, given: 'Pt' };
const steel = { ...rope, us: false, P: 60e3, H: 1.2, mid: true, A: 300e-6, E: 200e9, sY: 250e6 };
const scenarios = [
  { id: 'two', short: 'Two legs', name: 'Two rope legs, each 30° off the vertical', ...rope },
  { id: 'three', short: 'A third leg', name: 'A third leg straight down', ...rope, mid: true },
  { id: 'bracket', short: 'Wall bracket', name: 'A level bar and a slanted bar on a wall', ...steel, kind: 'wall', mid: false, P: 30e3, H: 2, theta: Math.atan(2 / 1.5) / DEG, A: 400e-6 },
  { id: 'flat', name: 'Two rope legs, each 60° off the vertical', ...rope, theta: 60 },
  { id: 'hangers', name: 'Three steel hangers', ...steel },
];
const wide = (s) => s.kind === 'wall';
const reach = (s) => (wide(s) ? [43, 70] : [8, 60]);

/** The pull in the slanted bars and in the other one, at an angle θ from the vertical. */
function pulls(s, theta) {
  const c = cos(theta * DEG);
  if (wide(s)) { const k = s.below ? -1 : 1; return { side: (k * s.P) / c, other: -k * s.P * tan(theta * DEG) }; }
  if (s.mid) { const t = threeBar(s.P, s.H, theta, s.A, s.E); return { side: t.Ns, other: t.Nm }; }
  return { side: s.P / (2 * c), other: null };
}
/** The level bar of a bracket may have an area of its own. */
const areaOf = (s, i) => (wide(s) && i === 1 && s.A2 ? s.A2 : s.A);
/** The fixed ends of the bars, with the joint at the origin. The slanted one that is followed comes first. */
function anchors(s) {
  const t = tan(s.theta * DEG);
  if (wide(s)) return [[-s.H, (s.below ? -s.H : s.H) / t], [-s.H, 0]];
  return [[s.H * t, s.H], [-s.H * t, s.H], ...(s.mid ? [[0, s.H]] : [])];
}

const J = [0, 1.08];
const GRAPH = [-2.6, -1.2];

function build(ctx) {
  const stage = createStage(ctx);
  const line = (color, width, opacity, answer = true) => createLines(stage, { color, width, opacity, answer });
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const bead = (r, answer) => stage.bead(r, M.white, answer);
  const anchor = bead(0.12, false);
  return {
    stage, map: createWindow(stage, { x: { name: 'angle from the vertical', unit: '°', at: [-3.0, 3.0], step: 10 }, y: { name: '', at: GRAPH, n: 3 } }),
    bars: Array.from({ length: 3 }, () => createPlate(stage, { most: 4, edge: 0.7 })), ink: Array.from({ length: 3 }, () => createPlate(stage, { most: 4, edge: 0, z: 0.03, answer: true })),
    before: line(M.white, 1.4, 0.4, false), beam: line(M.white, 3, 0.8, false), hatch: line(M.white, 1.3, 0.4, false), pins: Array.from({ length: 3 }, () => bead(0.08, false)),
    joint: bead(0.1, false), path: line(M.white, 2, 0.75), grow: line(M.white, 4.5, 1), swing: line(M.white, 1.5, 0.6), swept: line(M.white, 1.3, 0.55, false),
    load: createLoad(stage, { hold: true }), anchor, hold: grip(anchor, 0.55),
    side: line(M.red, 3, 0.95), other: line(M.red, 1.8, 0.7), push: line(M.blue, 1.8, 0.8), zero: line(M.white, 1.6, 0.5, false), now: line(M.white, 1.3, 0.35), dots: [bead(0.1, true), bead(0.08, true)],
    tags: { N: Array.from({ length: 3 }, () => tag(7, { answer: true })), drop: stage.tag('', { cls: 'live', rank: 9, answer: true }), angle: tag(8, { given: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }) },
    offered: true,
  };
}
const force = (s, x) => (s.us ? `${round(x / LBF)} lb` : `${fig(x / 1e3)} kN`);
/** The drop while it moves: its decimals are set by the largest it will reach. */
const living = (s, x, most) => (s.us ? `${steady(x / IN, most / IN / 6)} in` : `${steady(x / 1e-3, most / 1e-3 / 6)} mm`);
const mark = (s, x, how = force) => `${x < 0 ? '−' : ''}${how(s, abs(x))}`;
const small = (s, x) => (s.us ? `${fig(x / IN)} in` : `${fig(x / 1e-3)} mm`);

export default defineScene({
  id: 'bridle', exam: 'u3', title: 'Hanging joint', hint: 'Drag the white dot to spread the bars. Pull the yellow one for more load.', gapLimit: 1e-9, scenarios,
  scene: {
    views: { joint: { label: 'The joint', flat: true, dir: [0, 0, 1], at: [0, -0.08, 0], w: 4, h: 3.5 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: h.wall ? 'y' : 'x', key: 'theta' }, { grip: h.load.grip, axis: 'y', key: 'P' }],
      down(s, h) { take(s, h); h.from = null; },
      move(s, h, at, part) {
        h.from ??= { at, P: s.P, run: h.run };
        const d = (at - h.from.at) * (part.key === 'theta' && s.below ? -1 : 1);
        const [lo, hi] = reach(s);
        if (part.key === 'P') { const step = s.us ? 50 * LBF : 1e3; s.P = min(s.us ? 4000 * LBF : 90e3, max(step, round((h.from.P - d * h.newton) / step) * step)); return; }
        // The hand moves the anchor along the beam, or up the wall.
        const run = max(0.05, h.from.run + d);
        s.theta = min(hi, max(lo, round(2 * atan2(h.wall ? h.fixed : run, h.wall ? run : h.fixed) / DEG) / 2));
      },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['theta', 'Angle from the vertical (°)', (s) => [...reach(s), 0.5]], ['P', 'Load (lb)', [100, 4000, 50], CSS.yellow], ['Pk', 'Load (kN)', [1, 90, 1], CSS.yellow],
    ['H', 'Height of the beam above the joint (m)', [0.6, 3, 0.1]], ['A', 'Area of each bar (mm²)', [100, 800, 10]],
  ],
  get: (s, key) => ({ theta: s.theta, P: s.P / LBF, Pk: s.P / 1e3, H: s.H, A: s.A * 1e6 })[key],
  set(s, key, v) { if (key === 'P') s.P = v * LBF; else if (key === 'Pk') s.P = v * 1e3; else s[key] = v * { theta: 1, H: 1, A: 1e-6 }[key]; },
  hidden: (s, key) => (s.us ? ['Pk', 'H', 'A'].includes(key) : key === 'P' || (key === 'H' && wide(s))),
  note: 'The movement is drawn many times too large.',
  ...mover('theta', { from: (s) => reach(s)[0], to: (s) => reach(s)[1], watch: 8 }),
  sweep: (s) => ({ key: 'theta', lo: reach(s)[0], hi: reach(s)[1] }),
  compute(s) {
    const { side, other } = pulls(s, s.theta);
    const c = cos(s.theta * DEG);
    const at = anchors(s);
    const long = hypot(...at[0]);
    const grow = (side * long) / (s.A * s.E);
    let u = 0;
    let v;
    let short = 0;
    if (wide(s)) {
      // Each bar's stretch is the joint's move measured along that bar.
      short = (other * s.H) / (areaOf(s, 1) * s.E);
      u = short;
      // The slanted bar points along (sin θ, ∓cos θ) from its pin, and its stretch is the joint's move along it.
      v = ((s.below ? 1 : -1) * (grow - u * sin(s.theta * DEG))) / c;
    } else v = -grow / c;
    const N = wide(s) ? [side, other] : [side, side, ...(s.mid ? [other] : [])];
    return { side, other: other ?? 0, middle: s.mid ? other : 0, N, long, grow, short, u, v, drop: -v, across: abs(u), stress: side / s.A, most: max(...N.map((n, i) => abs(n) / areaOf(s, i))), stressMid: s.mid ? other / s.A : 0, share: s.mid ? other / s.P : 0, half: side / s.P, theta: s.theta };
  },
  verify(s, c) {
    const k = pinJoint([0, 0], anchors(s).map((from, i) => ({ from, A: areaOf(s, i), E: s.E })), [0, -s.P]);
    const force = max(...k.members.map((m, i) => abs(m.N - c.N[i]))) / s.P;
    const move = hypot(k.u - c.u, k.v - c.v) / hypot(c.u, c.v);
    const energy = c.N.reduce((sum, N, i) => sum + (N * N * hypot(...anchors(s)[i])) / (2 * areaOf(s, i) * s.E), 0);
    return max(force, move, abs(energy - (s.P * c.drop) / 2) / energy, k.residual / s.P);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, map } = h;
    const fresh = h.was !== s.scenarioId;
    const tells = (k) => !ctx.blind || s.given.includes(k);
    const wall = wide(s);
    const K = wall ? 1.22 * (2 / s.H) : 1.72 / s.H; // scene units for each metre
    const O = wall ? [0.85, s.below ? 2.7 : 0.6] : J;
    const at = anchors(s).map(([x, y]) => [O[0] + K * x, O[1] + K * y]);
    h.wall = wall;
    h.fixed = K * s.H;
    h.run = wall ? abs(at[0][1] - O[1]) : at[0][0] - O[0];

    // The joint's move keeps one scale while a hand is on the lab.
    if (fresh || !h.held) { h.goal = 0.62 / ladder(max(c.drop, 1e-6)); h.newton = ladder(s.P) / 0.75; }
    h.gain = fresh || !h.gain ? h.goal : h.gain + (h.goal - h.gain) * min(1, 7 * ctx.dt);
    const g = ctx.blind ? 0 : h.gain;
    const now = [O[0] + g * c.u, O[1] + g * c.v];
    const full = s.sY || 40 * KSI;
    at.forEach((p, i) => {
      const long = hypot(now[0] - p[0], now[1] - p[1]);
      const w = 0.035 + (s.us ? 0.02 : 0.045);
      const [nx, ny] = [(-(now[1] - p[1]) / long) * w, ((now[0] - p[0]) / long) * w];
      const shape = [[p[0] + nx, p[1] + ny], [now[0] + nx, now[1] + ny], [now[0] - nx, now[1] - ny], [p[0] - nx, p[1] - ny]];
      h.bars[i].draw(shape);
      h.ink[i].draw(shape);
      h.ink[i].paint(sign(c.N[i])[0]);
      h.ink[i].face.material.transparent = true;
      h.ink[i].face.material.opacity = 0.22 + 0.7 * min(1, abs(c.N[i]) / areaOf(s, i) / full);
      h.pins[i].position.set(...p, 0.15);
      const o = tags.N[i];
      stage.say(o, mark(s, c.N[i]));
      o.element.style.color = sign(c.N[i])[1];
      // Beside its own bar, on the outside.
      const f = wall && s.below ? 0.4 : wall ? 0.55 : 0.35;
      const q = [p[0] + f * (now[0] - p[0]), p[1] + f * (now[1] - p[1])];
      const off = wall ? [0.62, s.below ? -0.3 : 0.3] : [i ? -0.55 : 0.55, -0.18];
      // The middle leg's pull stands over the beam, clear of the angle.
      if (i === 2) o.position.set(p[0], p[1] + 0.36, 0.6);
      // The level bar's stands outside the joint's whole move: above where it was, or below where it goes.
      else if (wall && i === 1) o.position.set((p[0] + O[0]) / 2, s.below ? O[1] + 0.25 : min(q[1], O[1]) - 0.42, 0.6);
      else o.position.set(q[0] + off[0], q[1] + off[1], 0.6);
    });
    for (const i of [0, 1, 2]) if (!at[i]) { h.bars[i].show(false); h.ink[i].show(false); h.pins[i].visible = false; stage.show(tags.N[i], false); } else { h.pins[i].visible = true; stage.show(tags.N[i], true); }
    h.before.draw(...(g ? at.map((p) => [[...p, 0.02], [...O, 0.02]]) : []));

    // The beam or the wall that the bars hang from.
    const strokes = (n, f) => Array.from({ length: n }, (_, k) => f((k + 0.5) / n));
    if (wall) {
      const x = at[1][0];
      const far = K * (s.H / tan(43 * DEG)) + 0.14;
      const [low, top] = s.below ? [O[1] - far, O[1] + 0.4] : [O[1] - 0.4, O[1] + far];
      h.beam.draw([[x, low], [x, top]]);
      h.hatch.draw(...strokes(12, (f) => { const y = low + f * (top - low); return [[x, y + 0.09], [x - 0.17, y - 0.09]]; }));
      h.anchor.position.set(...at[0], 0.4);
    } else {
      const y = at[0][1];
      h.beam.draw([[-3.3, y], [3.3, y]]);
      h.hatch.draw(...strokes(20, (f) => { const x = -3.3 + f * 6.6; return [[x - 0.09, y], [x + 0.09, y + 0.17]]; }));
      h.anchor.position.set(...at[0], 0.4);
    }
    h.anchor.visible = h.hold.visible = !ctx.blind;

    // The triangle at the joint: its move, the part along the bar, and the part across it.
    const p0 = at[0];
    const e = [(O[0] - p0[0]) / hypot(O[0] - p0[0], O[1] - p0[1]), (O[1] - p0[1]) / hypot(O[0] - p0[0], O[1] - p0[1])];
    const foot = [O[0] + g * c.grow * e[0], O[1] + g * c.grow * e[1]];
    h.path.draw(g ? [[...O, 0.5], [...now, 0.5]] : [[0, 0], [0, 0]]);
    h.grow.draw(g ? [[...O, 0.55], [...foot, 0.55]] : [[0, 0], [0, 0]]);
    const dash = (a, b, n) => Array.from({ length: n }, (_, i) => [i / n, (i + 0.55) / n].map((f) => [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]), 0.5]));
    h.swing.draw(...(g ? dash(foot, now, 7) : []));
    h.joint.position.set(...now, 0.5);

    // The angle the question is about.
    const r = 0.55;
    const base = wall ? at[0] : O;
    const turn = wall && !s.below ? -90 * DEG : 90 * DEG;
    const by = wall && !s.below ? s.theta * DEG : -s.theta * DEG;
    h.swept.draw(Array.from({ length: 19 }, (_, i) => { const a = turn + (by * i) / 18; return [base[0] + r * cos(a), base[1] + r * sin(a), 0.2]; }), ...(wall || s.mid ? [] : dash(O, [O[0], O[1] + 0.95], 6)));
    stage.say(tags.angle, `${Number(s.theta.toFixed(s.run.playing ? 0 : 1))}°`);
    const mid = turn + by / 2;
    if (!wall && s.theta < 40) tags.angle.position.set(O[0] + 0.6 * sin(s.theta * DEG) + 0.4, O[1] + 0.5, 0.6);
    // On a wall the two bars leave no room between them when they lie flat, so the angle is written behind the wall.
    else if (wall) tags.angle.position.set(base[0] - 0.55, base[1] + (s.below ? 0.3 : -0.3), 0.6);
    else tags.angle.position.set(base[0] + 0.85 * cos(mid), base[1] + 0.85 * sin(mid), 0.6);
    stage.show(tags.angle, tells('t'));

    // The load hangs from the joint.
    h.load.set([now[0], now[1] - 0.1], [0, -1], s.P / h.newton, tells('P') ? force(s, s.P) : '', [0.72, 0.05]);
    h.load.knob.visible = h.load.grip.visible = !ctx.blind;
    stage.say(tags.drop, `drops ${living(s, c.drop, 4 * abs(pulls(s, 45).side) * s.H / (s.A * s.E))}`);
    tags.drop.position.set(now[0] + (wall ? 1.15 : -1.2), now[1] + (wall ? 0.02 : -0.35), 0.6);

    // The pull in each bar against the angle, under the picture.
    const [lo, hi] = reach(s);
    const unit = s.us ? LBF : 1e3;
    const T = (t) => pulls(s, t);
    const top = max(T(hi).side, T(lo).side, T(hi).other ?? 0, T(lo).other ?? 0) / unit;
    const low = min(0, T(hi).side, T(hi).other ?? 0, T(lo).other ?? 0) / unit;
    const key = `${ctx.blind}${s.us}`;
    if (key !== h.face) map.label({ y: { bare: ctx.blind } });
    h.face = key;
    if (!h.held || fresh) map.fit({ x: [0, 80], y: [1.12 * low, 1.12 * top] }, fresh);
    map.face(ctx);
    const paint = (o, v) => o.o.material.color.set(sign(v)[0]);
    paint(h.side, c.side);
    const curve = (f) => Array.from({ length: 41 }, (_, i) => { const t = lo + ((hi - lo) * i) / 40; return [map.X(t), map.Y(f(t) / unit), 0.05]; });
    h.side.draw(curve((t) => T(t).side));
    const second = T(s.theta).other;
    h.other.draw(...(second > 0 ? [curve((t) => T(t).other)] : []));
    h.push.draw(...(second < 0 ? [curve((t) => T(t).other)] : []));
    h.zero.draw([[map.at.x[0], map.Y(0), 0.02], [map.at.x[1], map.Y(0), 0.02]]);
    const x = map.X(s.theta);
    h.now.draw([[x, GRAPH[0], 0.02], [x, GRAPH[1], 0.02]]);
    h.dots[0].position.set(x, map.Y(c.side / unit), 0.2);
    h.dots[0].material.color.set(sign(c.side)[0]);
    h.dots[1].visible = second !== null;
    if (second !== null) { h.dots[1].position.set(x, map.Y(second / unit), 0.2); h.dots[1].material.color.set(sign(second)[0]); }
    h.names ??= [0, 1, 2].map((i) => stage.tag('', { cls: 'part', rank: 6 - i, answer: i > 0 }));
    stage.say(h.names[0], s.us ? 'pull (lb)' : 'force (kN)');
    h.names[0].position.set(map.at.x[0] - 0.35, GRAPH[1] + 0.27, 0);
    h.names[0].center.set(0, 0.5);
    const end = map.X(hi) + 0.12;
    const label = (o, text, y, hue) => { stage.say(o, text); o.center.set(0, 0.5); o.position.set(end, y, 0.2); o.element.style.color = hue; };
    label(h.names[1], wall ? 'slanted' : s.mid ? 'side' : 'each leg', map.Y(T(hi).side / unit), sign(c.side)[1]);
    if (second !== null) label(h.names[2], wall ? 'level' : 'middle', map.Y(T(hi).other / unit), sign(second)[1]);
    stage.show(h.names[2], second !== null);
    stage.say(tags.hint, wall ? 'Slide the white dot on the wall' : 'Slide the white dot');
    tags.hint.position.set(wall ? 1.35 : 2.35, wall ? (s.below ? 0.6 : 2.95) : J[1] - 0.45, 0.5);
    stage.show(tags.hint, h.offered && !ctx.blind);
    h.was = s.scenarioId;
    return [];
  },
  law: (s) => (s && wide(s) ? [String.raw`N_1=${s.below ? '-' : ''}\frac{P}{\cos\theta}`, String.raw`N_2=${s.below ? '' : '-'}P\tan\theta`] : s?.mid ? [String.raw`N_m=\frac{P}{1+2\cos^3\theta}`, String.raw`N_s=N_m\cos^2\theta`] : [String.raw`N=\frac{P}{2\cos\theta}`, String.raw`\text{drop}=\frac{\delta}{\cos\theta}`]),
  liveRows: (s, c) => (wide(s)
    ? term('slanted bar', mark(s, c.side), sign(c.side)[1]) + term('level bar', mark(s, c.other), sign(c.other)[1]) + term('slanted bar changes', mark(s, c.grow, small)) + term('level bar changes', mark(s, c.short, small)) + term('joint moves across', mark(s, c.u, small))
    : term(s.mid ? 'each side leg' : 'each leg', force(s, c.side), CSS.red) + (s.mid ? term('middle leg', force(s, c.middle), CSS.red) : '') + term('a slanted leg stretches', small(s, c.grow)) + (s.mid ? term('stress in the middle', s.us ? `${fig(c.stressMid / KSI)} ksi` : `${fig(c.stressMid / 1e6)} MPa`) : '')) + total('the joint drops', small(s, c.drop)),
  coach(s, c) {
    if (s.sY && c.most > s.sY) return { title: 'Past yield', body: `One bar is at ${fig(c.most / 1e6)} MPa and mild steel yields at ${fig(s.sY / 1e6)} MPa. The bars no longer stretch in step with their pull.` };
    if (wide(s)) return { title: 'One is pulled, one is pressed', body: s.below ? `The slanted bar props the joint up, so it is pressed with ${force(s, -c.side)}. It also pushes the joint away from the wall, and the level bar holds it back with ${force(s, c.other)}. The joint goes where both changed lengths meet.` : `The slanted bar holds the load up, so it needs ${force(s, c.side)}. That pull also drags the joint toward the wall, and the level bar presses back with ${force(s, -c.other)}. The joint goes where both changed lengths meet.` };
    if (s.mid) return { title: 'The drop sets the shares', body: `The middle leg stretches by the whole drop. A side leg stretches by only ${fig(cos(s.theta * DEG))} of it, over a longer length. So the middle leg takes ${fig(100 * c.share)}% of the load, and each side leg pulls ${force(s, c.side)}.` };
    if (s.theta > 45) return { title: 'Flat legs pull hard', body: `Only the upright part of each pull holds the load. At ${fig(s.theta)}° each leg pulls ${force(s, c.side)}, which is ${fig(c.half)} of the whole load. The drop is ${fig(c.drop / c.grow)} times what a leg stretches.` };
    return { title: 'Half the load, and a bit more', body: `Upright legs would each pull half the load. At ${fig(s.theta)}° each pulls ${force(s, c.side)}. The short solid line at the joint is how much the leg has stretched. The dashed line is how far it has swung.` };
  },
});
