/**
 * Shows that the stress on a cut depends on how the cut is turned. A bar carries one pull P. Cut square, all of it
 * pulls straight across. Turn the cut and the same P lands on a longer face, part across it and part along it.
 * The part along it is largest at 45°. A glued bar has a limit for each part, so its best angle is where they meet.
 *
 * compute() is the closed form. verify() turns the stress with the transformation equations, balances the forces
 * on one piece, scans for the largest shear, and puts the glue's largest load back on the cut.
 */
import { inclined, inclinedByCut, scarfLimits, transform } from '@flux/subjects/mechanics/materials.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, createStage } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { ladder, take } from '@flux/shells/scene/parts.js';
import { createLoad, createPlate, createStress, sign } from '../scene/solid.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { fig } from '../ui/format.js';

const { PI, abs, atan2, cos, max, min, round, sin, tan } = Math;
const MAX = 65;
const DEG = PI / 180;
const base = { P: 20e3, A: 200e-6, theta: 0, glue: false, sa: 8e6, ta: 5e6, asks: '' };
const scenarios = [
  { id: 'square', short: 'Pulled', name: 'A bar in tension', ...base },
  { id: 'compression', short: 'Pushed', name: 'A bar in compression', ...base, P: -36e3, A: 450e-6, theta: 30 },
  { id: 'glue', short: 'Glued', name: 'A bar glued on the cut', ...base, P: 4.2e3, A: 400e-6, theta: 32, glue: true },
  { id: 'tension', name: 'Tension, cut at 30°', ...base, theta: 30 },
  { id: 'shear45', name: 'Tension, cut at 45°', ...base, theta: 45 },
  { id: 'scarf', name: 'Glued at 60°', ...base, P: 4.6e3, A: 400e-6, theta: 60, glue: true },
];
const H = 0.75; // half the bar's depth
const GAP = 1.2;
const LEFT = -2.75;
const RIGHT = 3.15;
const TOP = 1.75; // the bar's middle
const TALL = 0.95; // a stress of P/A is drawn at most this tall

const MPa = (x) => `${fig(abs(x) / 1e6)} MPa`;
const kN = (x) => `${fig(abs(x) / 1e3)} kN`;

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'angle of the cut', unit: '°', at: [LEFT, RIGHT], step: 15 }, y: { name: 'stress', unit: 'MPa', at: [-3, -0.55], n: 4 } });
  const line = (color, width, opacity, answer = true) => createLines(stage, { color, width, opacity, answer, most: 240 });
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const pull = createLoad(stage, { hold: true });
  const turn = createLoad(stage, { hold: true });
  turn.hide();
  turn.knob.visible = true;
  turn.knob.material.color.set(M.white);
  return {
    stage, map, pull, turn, back: createLoad(stage), left: createPlate(stage), right: createPlate(stage),
    square: line(M.white, 1.6, 0.55, false), cut: line(M.white, 3.4, 0.95, false), bow: line(M.white, 2, 0.9, false),
    normal: createStress(stage, { color: M.red }), shear: createStress(stage, { color: M.green }),
    sig: line(M.red, 3, 0.95), tau: line(M.green, 3, 0.95), now: line(M.white, 1.4, 0.4, false), level: line(M.yellow, 2.4, 0.9, false),
    dots: [stage.bead(0.1, M.red), stage.bead(0.1, M.green)],
    tags: {
      sig: tag(8, { cls: 'live', answer: true }), tau: tag(8, { cls: 'live', answer: true, color: CSS.green }), angle: tag(9, { given: true }), area: tag(5, { given: true }),
      sigLine: tag(6, { answer: true, color: CSS.red }), tauLine: tag(6, { answer: true, color: CSS.green }), verdict: stage.tag('', { cls: 'live', rank: 10, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    ref: 0, offered: true,
  };
}

export default defineScene({
  id: 'cut', exam: 'u1', title: 'Inclined cut', hint: 'Pull the white dot to turn the cut. Pull the yellow dot to change the load.', gapLimit: 1e-3, scenarios,
  scene: {
    views: { cut: { label: 'The cut', flat: true, dir: [0, 0, 1], at: [0.15, -0.28, 0], w: 4.05, h: 3.55 } },
    hand: {
      parts: (h) => [{ grip: h.turn.grip, axis: 'xy', turn: true }, { grip: h.pull.grip, axis: 'x' }],
      down(s, h) { take(s, h); },
      move(s, h, at, part) {
        if (part.turn) { s.theta = min(MAX, max(0, round(atan2(at.x, max(0.05, at.y - TOP)) / DEG))); return; }
        const F = max(0.05, at - RIGHT - 0.12) / h.F;
        const step = s.glue ? 100 : 500;
        s.P = (s.P < 0 ? -1 : 1) * min(s.glue ? 12e3 : 80e3, max(step, round(F / step) * step));
      },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['theta', 'Angle of the cut (°)', [0, MAX, 1]],
    ['P', 'Load (kN)', (s) => (s.glue ? [0.5, 12, 0.1] : s.P < 0 ? [-80, -1, 0.5] : [1, 80, 0.5]), CSS.yellow],
    ['A', 'Area of the bar (mm²)', [50, 1200, 10]],
    ['sa', 'Glue holds, in tension (MPa)', [2, 14, 0.5], CSS.red], ['ta', 'Glue holds, in shear (MPa)', [2, 14, 0.5], CSS.green],
  ],
  get: (s, key) => ({ theta: s.theta, P: s.P / 1e3, A: s.A * 1e6, sa: s.sa / 1e6, ta: s.ta / 1e6 })[key],
  set(s, key, v) { s[key] = v * { theta: 1, P: 1e3, A: 1e-6, sa: 1e6, ta: 1e6 }[key]; },
  hidden: (s, key) => (key === 'sa' || key === 'ta') && !s.glue,
  note: 'The angle is between the cut and a square cut. It is also the angle between the bar and the line that stands straight out of the cut.',
  ...mover('theta', { to: MAX, watch: 9 }),
  sweep: () => ({ key: 'theta', lo: 0, hi: MAX }),
  compute(s) {
    const a = inclined(s.P, s.A, s.theta);
    const t = s.theta * DEG;
    const c = { P: s.P, A: s.A, theta: s.theta, sigma0: s.P / s.A, sigma: a.sigma, tau: a.tau, areaCut: a.area, N: s.P * cos(t), V: s.P * sin(t), tauMax: abs(s.P) / (2 * s.A) };
    if (!s.glue) return c;
    const lim = scarfLimits(s.A, s.theta, s.sa, s.ta);
    const bt = Math.atan(s.ta / s.sa) / DEG;
    return { ...c, Pglue: lim.P, governs: lim.governs, Psquare: s.sa * s.A, holds: s.P <= lim.P * (1 + 1e-9), meet: bt, Pmeet: scarfLimits(s.A, bt, s.sa, s.ta).P };
  },
  verify(s, c) {
    const s0 = abs(c.sigma0);
    const b = inclinedByCut(s.P, s.A, s.theta);
    const t = transform(s.P / s.A, 0, 0, s.theta);
    let peak = 0;
    for (let th = 0; th <= 90; th += 0.05) peak = max(peak, abs(inclined(s.P, s.A, th).tau));
    let gap = max(abs(c.sigma - b.sigma), abs(c.tau - b.tau), abs(c.sigma - t.sx), abs(c.tau + t.txy), abs(peak - c.tauMax), abs(b.N - c.N) / s.A, abs(b.V - c.V) / s.A) / s0;
    if (s.glue) {
      const at = inclined(c.Pglue, s.A, s.theta);
      gap = max(gap, abs(max(at.sigma / s.sa, at.tau / s.ta) - 1));
      const m = inclined(c.Pmeet, s.A, c.meet);
      gap = max(gap, abs(m.sigma / s.sa - 1), abs(m.tau / s.ta - 1));
    }
    return gap;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, map } = h;
    const t = s.theta * DEG;
    const [st, ct] = [sin(t), cos(t)];
    const dx = H * tan(t);
    const s0 = abs(c.sigma0);
    // One scale for every stress in the picture. It waits while a hand is on the load.
    const want = ladder(s0);
    if (!h.held || !h.ref) h.ref = h.was === s.scenarioId && h.ref ? h.ref + (want - h.ref) * min(1, 6 * ctx.dt) : want;
    const K = TALL / max(h.ref, s0);
    h.F = 0.8 / (s.glue ? 12e3 : 60e3);
    const PL = 0.18 + abs(s.P) * h.F;

    const y = (v) => TOP + v;
    h.left.draw([[LEFT, y(-H)], [-dx, y(-H)], [dx, y(H)], [LEFT, y(H)]]);
    h.right.draw([[GAP - dx, y(-H)], [RIGHT, y(-H)], [RIGHT, y(H)], [GAP + dx, y(H)]]);
    h.square.draw([[0, y(-H), 0.1], [0, y(H + 0.34), 0.1]]);
    const reach = H / ct + 0.42;
    const knob = [reach * st, y(reach * ct)];
    h.cut.draw([[-dx, y(-H), 0.2], [...knob, 0.2]]);
    h.bow.draw(s.theta > 2 ? arc(0, TOP, 0.5, PI / 2, PI / 2 - t, 16).map((q) => [...q, 0.2]) : []);
    h.turn.knob.position.set(...knob, 0.6);
    for (const k of ['turn', 'pull']) h[k].grip.visible = !ctx.blind;
    h.turn.knob.visible = !ctx.blind;

    // The load at both ends. In compression the arrows point at the bar.
    const pulling = s.P >= 0;
    const ends = (o, x, way, text) => (pulling ? o.set([x, TOP], [way, 0], PL, text, [-0.3 * PL, 0.34]) : o.set([x + way * PL, TOP], [-way, 0], PL, text, [-0.3 * PL, 0.34], 0));
    ends(h.pull, RIGHT + 0.04, 1, s.asks === 'P' ? 'P' : kN(s.P));
    ends(h.back, LEFT - 0.04, -1, '');

    // The stress on the face of the left piece: one part straight out of the face, one part along it.
    const [a, b] = [[-dx, y(-H)], [dx, y(H)]];
    const [ink, css] = sign(c.sigma);
    h.normal.paint(ink);
    h.normal.normal(a, b, [ct, -st], abs(c.sigma) * K, { press: !pulling });
    h.shear.along(a, b, c.tau * K, { gap: 0.56, side: 0.17 });
    stage.say(tags.sig, `${pulling ? 'across' : 'pressing'} ${MPa(c.sigma)}`);
    tags.sig.element.style.color = css;
    tags.sig.position.set(-1.25, y(-H - 0.36), 0.5);
    stage.say(tags.tau, `along ${MPa(c.tau)}`);
    tags.tau.position.set(1.45, y(-H - 0.36), 0.5);
    stage.show(tags.tau, s.theta > 0.5);
    stage.say(tags.angle, `${fig(round(s.theta * 10) / 10)}°`);
    tags.angle.position.set(dx / 2 - (s.theta < 12 ? 0.42 : 0.05), y(H + 0.27), 0.5);
    stage.say(tags.area, `${fig(s.A * 1e6)} mm²`);
    tags.area.position.set(LEFT + 0.62, y(-H + 0.22), 0.5);
    stage.show(tags.area, s.theta < 45);

    // The same two parts for every angle, or for glue the load each part allows.
    const N = 91;
    const angles = Array.from({ length: N }, (_, i) => i);
    const bare = ctx.blind;
    const kind = `${s.glue},${bare}`;
    if (kind !== h.kind) map.label({ y: s.glue ? { name: 'load', unit: 'kN', times: 1e-3, bare } : { name: 'stress', unit: 'MPa', times: 1e-6, bare } });
    h.kind = kind;
    const most = s.glue ? max(2.1 * c.Psquare, 1.12 * abs(s.P)) : 0;
    if (!h.held) map.fit({ x: [0, 90], y: s.glue ? [0, most] : pulling ? [0, 1.12 * s0] : [-1.12 * s0, 0] }, h.was !== s.scenarioId);
    map.face(ctx);
    const spot = (th, v) => [map.X(th), map.Y(v), 0.05];
    const inside = (v) => v <= map.range.y[1] * 1.001;
    const curve = (f) => { const out = [[]]; for (const th of angles) { const v = f(th); if (Number.isFinite(v) && inside(v)) out.at(-1).push(spot(th, v)); else if (out.at(-1).length) out.push([]); } return out.filter((l) => l.length > 1); };
    const f = s.glue ? { sig: (th) => (th > 89 ? Infinity : scarfLimits(s.A, th, s.sa, s.ta).Psig), tau: (th) => (th > 89 ? Infinity : scarfLimits(s.A, th, s.sa, s.ta).Ptau) } : { sig: (th) => inclined(s.P, s.A, th).sigma, tau: (th) => inclined(s.P, s.A, th).tau };
    h.sig.o.material.color.set(s.glue ? M.red : ink);
    h.sig.draw(...curve(f.sig));
    h.tau.draw(...curve(f.tau));
    h.now.draw([spot(s.theta, map.range.y[0]), spot(s.theta, map.range.y[1])]);
    h.level.draw(...(s.glue ? [[spot(0, s.P), spot(90, s.P)]] : []));
    const values = [f.sig(s.theta), f.tau(s.theta)];
    h.dots.forEach((o, i) => { o.visible = inside(values[i]); if (o.visible) o.position.set(map.X(s.theta), map.Y(values[i]), 0.1); });
    h.dots[0].material.color.set(s.glue ? M.red : ink);
    tags.sigLine.element.style.color = s.glue ? CSS.red : css;
    stage.say(tags.sigLine, s.glue ? 'most in tension' : 'across');
    stage.say(tags.tauLine, s.glue ? 'most in shear' : 'along');
    const up = pulling ? 1 : -1;
    if (s.glue) {
      tags.sigLine.position.set(map.X(9), map.Y(f.sig(9)) - 0.3, 0.1);
      tags.tauLine.position.set(map.X(56), map.Y(f.tau(45)) - 0.42, 0.1);
    } else {
      tags.sigLine.position.set(map.X(21) + 0.35, map.Y(f.sig(21)) + up * 0.22, 0.1);
      tags.tauLine.position.set(map.X(67) + 0.35, map.Y(f.tau(67)) + up * 0.22, 0.1);
    }
    stage.say(tags.verdict, !s.glue ? '' : c.holds ? 'the glue holds' : `the glue ${c.governs === 'normal' ? 'pulls apart' : 'slides'}`);
    tags.verdict.element.style.color = s.glue && !c.holds ? (c.governs === 'normal' ? CSS.red : CSS.green) : '';
    tags.verdict.position.set(GAP / 2 + 0.1, y(H + 0.95), 0.5);
    stage.show(tags.verdict, s.glue);
    stage.say(tags.hint, 'Pull the white dot to turn the cut');
    tags.hint.position.set(-1.3, y(H + 0.95), 0.5);
    stage.show(tags.hint, h.offered && !s.glue && !ctx.blind);
    h.was = s.scenarioId;
    return [];
  },
  law: () => [String.raw`\textcolor{#fc6255}{\sigma}=\frac{P}{A}\cos^2\theta`, String.raw`\textcolor{#83c167}{\tau}=\frac{P}{2A}\sin 2\theta`],
  liveRows: (s, c) => term('area of the cut', `${fig(c.areaCut * 1e6)} mm²`) + term(c.P < 0 ? 'presses across' : 'pulls across', kN(c.N), sign(c.N)[1]) + term('slides along', kN(c.V), CSS.green)
    + (s.glue ? term('most the glue carries here', kN(c.Pglue)) + total('best angle under 45°', `${fig(c.meet)}°, ${kN(c.Pmeet)}`) : term(s.P < 0 ? 'pressing' : 'stress across', MPa(c.sigma), sign(c.sigma)[1]) + total('stress along', MPa(c.tau))),
  coach(s, c) {
    if (s.glue) {
      return c.holds
        ? { title: 'Both limits are met', body: `The yellow line is the load. It is under both curves here, so the glue holds. A square joint would carry ${kN(c.Psquare)}. The curves cross at ${fig(c.meet)}°, where the glue is used fully both ways and carries ${kN(c.Pmeet)}.` }
        : { title: c.governs === 'normal' ? 'The glue pulls apart' : 'The glue slides', body: `The load is above the ${c.governs === 'normal' ? 'red' : 'green'} curve. At this angle the glue carries only ${kN(c.Pglue)}. ${c.governs === 'normal' ? 'Turn the cut further: the face grows and less of the load pulls straight across it.' : 'Near 45° the most load slides along the glue. Turn it back or well past.'}` };
    }
    if (s.theta < 1) return { title: 'A square cut', body: `All of the load goes straight across, so the stress is P/A = ${MPa(c.sigma0)} and nothing slides. Turn the cut and a part along it appears.` };
    if (abs(s.theta - 45) < 1) return { title: 'The 45° cut', body: `The part along the cut is at its largest, P/2A = ${MPa(c.tauMax)}. The part across is the same size. A ductile bar in tension slips on these cuts.` };
    return { title: 'One load, two parts', body: `The cut is ${fig(c.areaCut / c.A)} times the bar's area. ${kN(c.N)} goes across it and ${kN(c.V)} along it. Both are divided by the larger area, so ${s.theta > 45 ? 'past 45° both stresses fall' : 'the stress across falls while the stress along still grows'}.` };
  },
});
