/**
 * Shows that a block pulled one way gives in the other two, and what that does to its volume. Then the same block
 * sheared: a shear is a pull along one diagonal and a push along the other, so E and ν already fix its stiffness G.
 *
 * compute() uses the small-strain forms. verify() multiplies the stretched sides out in full, and for the shear
 * moves the block's corners and measures its diagonals.
 *
 * ν: steel 0.30, aluminium 0.33, rubber taken as 0.49, cork taken as 0. The last two are rounded from the table in
 * Wikipedia, "Poisson's ratio".
 */
import { lateralStrain, shearModulus, uniaxialVolumeStrain, volumeChange } from '@flux/subjects/mechanics/materials.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, THREE, createStage } from '@flux/shells/scene/stage.js';
import { createRuler, take } from '@flux/shells/scene/parts.js';
import { createLoad, createPlate, createStress } from '../scene/solid.js';
import { defineScene, term, total } from '../scene/lab.js';
import { advance } from '@flux/shells/scene/run.js';
import { fig } from '../ui/format.js';

const { PI, abs, hypot, max, min, round, sqrt } = Math;
const MILLI = 1e-3;
const base = { shear: false, eps: 1e-3, nu: 0.3, E: 200e9, tau: 0, top: 2e-3, given: '' };
const scenarios = [
  { id: 'steel', short: 'Steel', name: 'Steel, pulled', ...base },
  { id: 'rubber', short: 'Rubber', name: 'Rubber, which keeps its volume', ...base, nu: 0.49 },
  { id: 'cork', short: 'Cork', name: 'Cork, pressed', ...base, nu: 0, eps: -1e-3, top: -2e-3 },
  { id: 'alum', name: 'Aluminium, pulled', ...base, nu: 0.33, E: 70e9 },
  { id: 'shear', short: 'Shear', name: 'Steel, sheared', ...base, shear: true, eps: 0, tau: 100e6, top: 150e6 },
];
const KEY = (s) => (s.shear ? 'tau' : 'eps');
const GAIN = 250;
const MAX = 2e-3;
const L = 2;
const H = 1.5;
const X0 = -2.6;
const Y = 1.65;
const EX = 2.45; // the middle of the end view
const SIDE = 1.7; // the sheared square
const ROWS = [-0.55, -1.05, -1.55];
const FLOOR = -2.45;
const EAST = new THREE.Vector3(1, 0, 0);
const WEST = new THREE.Vector3(-1, 0, 0);
const m = (x) => fig(abs(x) / MILLI);

function build(ctx) {
  const stage = createStage(ctx);
  const ruler = createRuler(stage, { x: [-2.9, 3.2], y: FLOOR });
  stage.tag('strain (millistrain)', { cls: 'part', rank: 4, x: 0.15, y: FLOOR - 0.75 });
  const line = (color, width, opacity, answer = true) => createLines(stage, { color, width, opacity, answer });
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const step = () => stage.force(M.red, CSS.red, 7);
  const names = [0, 1, 2].map(() => { const o = tag(8, { answer: true }); o.center.set(0, 0.5); return o; });
  return {
    stage, ruler, step: [step(), step(), step()], drop: line(M.white, 1.4, 0.4), zero: line(M.white, 1.6, 0.6), dot: stage.bead(0.12, M.white),
    ghost: line(M.white, 1.6, 0.5, false), block: createPlate(stage, { answer: true }), end: createPlate(stage, { answer: true }), plain: createPlate(stage), plainEnd: createPlate(stage), faces: [0, 1, 2, 3].map(() => createStress(stage, { color: M.green, answer: false })),
    pull: createLoad(stage, { hold: true }), back: createLoad(stage), long: line(M.red, 2.8, 0.95), short: line(M.blue, 2.8, 0.95), bow: line(M.white, 2, 0.9), base: line(M.white, 1.4, 0.35),
    small: createPlate(stage, { answer: true }), tug: createStress(stage, { color: M.red }), tug2: createStress(stage, { color: M.red }), press: createStress(stage, { color: M.blue }), press2: createStress(stage, { color: M.blue }),
    tags: {
      side: tag(5), end: tag(5), name: names, sum: stage.tag('', { cls: 'live', rank: 9, answer: true }), angle: tag(7, { answer: true }), given: tag(9, { given: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'poisson', exam: 'u2', title: 'Poisson and shear', hint: 'Pull the yellow dot to stretch or press the block.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { block: { label: 'The block', flat: true, dir: [0, 0, 1], at: [0.15, -0.1, 0], w: 4.05, h: 3.4 } },
    hand: {
      parts: (h) => [{ grip: h.pull.grip, axis: 'x' }],
      down(s, h) { take(s, h); h.from = null; },
      move(s, h, at) {
        h.from ??= { at, v: s[KEY(s)] };
        const d = at - h.from.at;
        if (s.shear) s.tau = min(200e6, max(0, round((h.from.v + (d / (SIDE * GAIN)) * shearModulus(s.E, s.nu)) / 1e6) * 1e6));
        else s.eps = min(MAX, max(-MAX, round((h.from.v + d / (L * GAIN)) / 1e-5) * 1e-5));
      },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['eps', 'Strain along the pull (millistrain)', [-2, 2, 0.01], CSS.red],
    ['nu', "Poisson's ratio", [0, 0.5, 0.01]],
    ['tau', 'Shear stress (MPa)', [0, 200, 1], CSS.green],
    ['E', 'Modulus E (GPa)', [40, 220, 1]],
  ],
  get: (s, key) => ({ eps: s.eps / MILLI, nu: s.nu, tau: s.tau / 1e6, E: s.E / 1e9 })[key],
  set(s, key, v) { s[key] = v * { eps: MILLI, nu: 1, tau: 1e6, E: 1e9 }[key]; },
  hidden: (s, key) => (s.shear ? key === 'eps' : key === 'tau' || key === 'E'),
  note: 'The change of shape is drawn 250 times too large.',
  moves: true,
  // The run goes from no load to `top`, which is a push for cork. The clock counts the fraction covered.
  pace(s) {
    const k = KEY(s);
    s.t0 = 0;
    s.t = s[k] / s.top;
    if (s.t < 0) { s.top = -s.top; s.t = -s.t; }
    s.run.speed = 1 / 7;
  },
  begin(s) {
    s.t = 0;
    s[KEY(s)] = 0;
  },
  seek(s) {
    if (s.run.stopAt != null) s[KEY(s)] = s.t * s.top;
  },
  replay(s) {
    if (s[KEY(s)] / s.top >= 1 - 1e-9) s[KEY(s)] = 0;
  },
  tick(dt, s) {
    if (!s.run.playing) return false;
    const k = KEY(s);
    s.t = max(0, s[k] / s.top);
    advance(s, dt);
    if (s.t >= 1) {
      s.t = 1;
      s.run.playing = false;
    }
    s[k] = s.t * s.top;
    return true;
  },
  sweep: () => ({ key: 'eps', lo: 0, hi: MAX }),
  compute(s) {
    const G = shearModulus(s.E, s.nu);
    const gamma = s.shear ? s.tau / G : 0;
    const eps = s.shear ? 0 : s.eps;
    const lateral = lateralStrain(s.nu, eps) + 0;
    return { eps, nu: s.nu, lateral, linear: uniaxialVolumeStrain(eps, s.nu), exact: volumeChange(eps, lateral, lateral), G, tau: s.shear ? s.tau : 0, gamma, along: s.shear ? s.tau / s.E : 0, across: s.shear ? (s.nu * s.tau) / s.E : 0, diagonal: gamma / 2 };
  },
  verify(s, c) {
    if (!s.shear) {
      // The three sides, then the volume, for a block 2 × 1.5 × 1.5. The small form drops only terms in ε².
      const v = (2 * (1 + c.eps) * (1.5 * (1 + c.lateral)) ** 2) / 4.5 - 1;
      const { eps: e, nu } = c;
      const whole = e * (1 - 2 * nu) + e * e * (nu * nu - 2 * nu) + nu * nu * e ** 3;
      return max(abs(v - whole), abs(c.exact - whole), max(0, abs(c.linear - whole) - 3 * e * e)) / max(abs(e), 1e-9);
    }
    // Slide the top by a hair and measure the diagonals of a unit square. Hooke's law along each must agree.
    const g = 1e-5;
    const k = c.gamma / g;
    const grow = (hypot(1 + g, 1) - sqrt(2)) / sqrt(2);
    const shrink = (hypot(1 - g, 1) - sqrt(2)) / sqrt(2);
    const long = (c.tau - s.nu * -c.tau) / s.E;
    return max(abs(((grow - shrink) / 2) * k - long), abs(c.along + c.across - c.diagonal)) / max(c.gamma, 1e-12);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, ruler } = h;
    const tells = (k) => !ctx.blind || s.given.includes(k);
    const pulling = c.eps >= 0;
    const g = c.gamma * GAIN;
    const steps = s.shear ? [c.along, c.across, 0] : [c.eps, c.lateral, c.lateral];

    // The block from the side and from its end, or the sheared square.
    const l = L * (1 + GAIN * c.eps);
    const t = H * (1 + GAIN * c.lateral);
    for (const k of ['small', 'plainEnd', 'end']) h[k].show(false);
    if (!s.shear) {
      const box = (x, w, k) => [[x, Y - k / 2], [x + w, Y - k / 2], [x + w, Y + k / 2], [x, Y + k / 2]];
      const ring = (p) => [...p, p[0]].map((q) => [...q, 0.1]);
      h.block.draw(box(X0, l, t));
      h.end.draw(box(EX - t / 2, t, t));
      h.ghost.draw(ring(box(X0, L, H)), ring(box(EX - H / 2, H, H)));
      if (ctx.blind) { h.plain.draw(box(X0, L, H)); h.plainEnd.draw(box(EX - H / 2, H, H)); }
      const F = 0.2 + (0.35 * abs(c.eps)) / MAX;
      const x = X0 + (ctx.blind ? L : l);
      if (pulling) { h.pull.set([x + 0.04, Y], [1, 0], F, tells('eps') ? `${m(c.eps)} longer` : '', [0.1, 0.36]); h.back.set([X0 - 0.04, Y], [-1, 0], F, ''); } else { h.pull.set([x + 0.04 + F, Y], [-1, 0], F, tells('eps') ? `${m(c.eps)} shorter` : '', [0.2, 0.36], 0); h.back.set([X0 - 0.04 - F, Y], [1, 0], F, '', [0, 0], 0); }
      for (const o of h.faces) o.hide();
      for (const k of ['tug', 'tug2', 'press', 'press2']) h[k].hide();
      for (const k of ['long', 'short', 'bow', 'base']) h[k].draw();
    } else {
      const [x0, y0] = [X0 + 0.1, Y - SIDE / 2];
      const d = SIDE * (ctx.blind ? 0 : g);
      const p = [[x0, y0], [x0 + SIDE, y0], [x0 + SIDE + d, y0 + SIDE], [x0 + d, y0 + SIDE]];
      h.block.draw(p);
      if (ctx.blind) h.plain.draw(p);
      h.ghost.draw([[x0, y0, 0.1], [x0 + SIDE, y0, 0.1], [x0 + SIDE, y0 + SIDE, 0.1], [x0, y0 + SIDE, 0.1], [x0, y0, 0.1]]);
      const size = 0.12 + (0.3 * c.tau) / 150e6;
      const sides = [[p[3], p[2], 1, 0.16], [p[0], p[1], -1, -0.16], [p[1], p[2], 1, -0.16], [p[0], p[3], -1, 0.16]];
      sides.forEach(([a, b, way, off], i) => h.faces[i].along(a, b, c.tau > 0 ? way * size : 0, { gap: 0.5, side: off }));
      h.long.draw([[...p[0], 0.2], [...p[2], 0.2]]);
      h.short.draw([[...p[1], 0.2], [...p[3], 0.2]]);
      h.base.draw([[x0, y0, 0.2], [x0, y0 + SIDE, 0.2]]);
      h.bow.draw(g > 0.03 ? arc(x0, y0, 1.15, PI / 2, PI / 2 - Math.atan(g), 12).map((q) => [...q, 0.25]) : []);
      h.pull.set([p[2][0] - 0.4, p[2][1]], [1, 0], 0.4, tells('tau') ? `${fig(c.tau / 1e6)} MPa` : '', [-SIDE / 2, 0.42]);
      h.back.hide();
      h.pull.arrow.visible = false;
      // The same stress on a square turned by 45°: a pull on one pair of faces and a push on the other.
      const r = 0.62;
      const q = [[EX, Y - r], [EX + r, Y], [EX, Y + r], [EX - r, Y]];
      h.small.draw(q);
      const n = 1 / sqrt(2);
      const tall = 0.1 + (0.42 * c.tau) / 150e6;
      const on = c.tau > 0 ? tall : 0;
      h.tug.normal(q[1], q[2], [n, n], on, { gap: 0.4 });
      h.tug2.normal(q[3], q[0], [-n, -n], on, { gap: 0.4 });
      h.press.normal(q[2], q[3], [-n, n], on, { gap: 0.4, press: true });
      h.press2.normal(q[0], q[1], [n, -n], on, { gap: 0.4, press: true });
    }
    h.block.show(!ctx.blind);
    if (!s.shear) h.end.show(!ctx.blind);
    h.plain.show(ctx.blind);
    h.plainEnd.show(ctx.blind && !s.shear);
    if (s.shear && ctx.blind) for (const k of ['long', 'short', 'bow']) h[k].draw();
    h.pull.label.element.style.color = s.shear ? CSS.green : CSS.yellow;
    h.pull.knob.visible = h.pull.grip.visible = !ctx.blind;

    stage.say(tags.side, s.shear ? 'sheared' : 'from the side');
    tags.side.position.set(X0 + (s.shear ? 0.1 + SIDE / 2 : L / 2), Y - (s.shear ? 1.32 : 1.12), 0.4);
    stage.say(tags.end, s.shear ? 'turned by 45°' : 'from its end');
    tags.end.position.set(EX, Y - (s.shear ? 1.32 : 1.12), 0.4);
    stage.show(tags.end, !(s.shear && ctx.blind));
    stage.say(tags.angle, `γ ${m(c.gamma)}`);
    tags.angle.position.set(X0 - 0.38, Y + 0.45, 0.4);
    stage.show(tags.angle, s.shear && g > 0.12);
    stage.say(tags.given, s.shear ? '' : `ν = ${fig(s.nu)}`);
    tags.given.position.set(EX, Y, 0.4);
    stage.show(tags.given, !s.shear && tells('nu'));

    // The strains laid end to end. Where the last one stops is the answer.
    ruler.fit(...(s.shear ? [0, 1.2] : c.eps < -1e-12 || s.top < 0 ? [-2.2, 1] : [-0.4, 2.7]));
    const X = (e) => ruler.X(e / MILLI);
    let at = 0;
    const words = s.shear ? ['the pull along it', 'the push across it', ''] : ['length', 'height', 'depth'];
    steps.forEach((e, i) => {
      const next = at + e;
      const [a, b] = [X(at), X(next)];
      const f = h.step[i];
      const ink = e >= 0 ? [M.red, CSS.red] : [M.blue, CSS.blue];
      f.arrow.traverse?.((o) => o.material?.color?.set(ink[0]));
      f.arrow.position.set(a, ROWS[i], 0.2);
      f.arrow.visible = abs(b - a) > 0.1;
      if (f.arrow.visible) { f.arrow.setDirection(b > a ? EAST : WEST); f.arrow.setLength(abs(b - a)); }
      stage.show(f.label, false);
      stage.say(tags.name[i], words[i] ? `${words[i]} ${abs(e) < 1e-9 ? '0' : `${e < 0 ? '−' : '+'}${m(e)}`}` : '');
      tags.name[i].element.style.color = abs(e) < 1e-9 ? '' : ink[1];
      tags.name[i].position.set(max(a, b) + 0.14, ROWS[i], 0.3);
      stage.show(tags.name[i], !!words[i]);
      at = next;
    });
    const links = [];
    let p = 0;
    steps.forEach((e, i) => { p += e; if (i < 2) links.push([[X(p), ROWS[i]], [X(p), ROWS[i + 1]]]); });
    h.zero.draw([[X(0), ROWS[0] + 0.25], [X(0), FLOOR]]);
    h.drop.draw(...links.slice(0, s.shear ? 1 : 2), [[X(at), ROWS[s.shear ? 1 : 2]], [X(at), FLOOR]]);
    h.dot.position.set(X(at), FLOOR, 0.3);
    const none = abs(at) < 1e-9;
    stage.say(tags.sum, s.shear ? `the long diagonal +${m(at)}` : none ? 'no change of volume' : `volume ${at < 0 ? '−' : '+'}${m(at)}`);
    tags.sum.position.set(min(1.9, X(at) + (s.shear ? 1.45 : 1.05)), FLOOR + 0.27, 0.4);
    stage.say(tags.hint, s.shear ? 'Pull the yellow dot to slide the top' : 'Pull the yellow dot, or push it');
    tags.hint.position.set(1.6, 2.85, 0.5);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law: (s) => (s?.shear ? [String.raw`\frac{\gamma}{2}=\textcolor{#fc6255}{\frac{\tau}{E}+\nu\frac{\tau}{E}}`, String.raw`G=\frac{\tau}{\gamma}=\frac{E}{2(1+\nu)}`] : [String.raw`\varepsilon_{\text{side}}=-\nu\varepsilon`, String.raw`\frac{\Delta V}{V}\approx\varepsilon-\nu\varepsilon-\nu\varepsilon`]),
  liveRows: (s, c) => (s.shear
    ? term('shear stress', `${fig(c.tau / 1e6)} MPa`, CSS.green) + term('angle γ', `${m(c.gamma)} millistrain`) + term('E', `${fig(s.E / 1e9)} GPa`) + total('G = τ/γ', `${fig(c.G / 1e9)} GPa`)
    : term('along the pull', `${fig(c.eps / MILLI)} millistrain`, c.eps < 0 ? CSS.blue : CSS.red) + term('each side', `${fig(c.lateral / MILLI)} millistrain`, c.lateral < 0 ? CSS.blue : CSS.red) + term('volume, multiplied out', `${fig(c.exact / MILLI)} millistrain`) + total('volume, added up', `${fig(c.linear / MILLI)} millistrain`)),
  coach(s, c) {
    if (s.shear) return { title: 'Shear is a pull and a push', body: `Turn the square by 45° and the same shear is a pull on two faces and a push on the other two. The pull stretches the long diagonal by τ/E. The push across it adds ν of that again. Together they are half the angle γ, so G is E/2(1 + ν) = ${fig(c.G / 1e9)} GPa. You never need a separate test for it.` };
    if (c.nu > 0.45) return { title: 'It keeps its volume', body: `Each side gives nearly half of what the length gains, and there are two sides. The three strains add to ${fig(c.linear / MILLI)} millistrain. At ν = 1/2 they add to nothing.` };
    if (c.nu < 0.02) return { title: 'The sides do not move', body: 'With ν near zero the block gets shorter and no wider. That is why a cork can be pressed into a bottle: it does not swell against the neck as you push.' };
    return { title: c.eps < 0 ? 'Shorter and wider' : 'Longer and thinner', body: `The length changes by ${fig(c.eps / MILLI)} millistrain and both sides by ${fig(c.lateral / MILLI)}. Count both sides: the volume changes by ${fig(c.linear / MILLI)} millistrain.` };
  },
});
