/**
 * X-ray: a beam of one wavelength turns on a stack of atom layers. The layers and the waves are drawn to one scale.
 * The wave from the next layer down travels further, and the learner watches that extra path grow to one whole
 * wavelength. Above, the pattern the detector records.
 *
 * Shows why a crystal reflects only at a few angles, 2d sin θ = λ, and why some planes give no peak at all: the
 * cell's other atoms lie half way between those layers, so their waves are half a wavelength out. The peaks are
 * checked by summing the waves from every atom of the cell and from 40 layers, and the extra path by the distances
 * from a far source to a far detector (packages/subjects/src/matsci/xrd.js).
 */
import { FAMILY, LAMBDA, NAMES, allowed, between, extraPath, extraPathByRays, heights, pattern, structureFactor, xrdChecked } from '@flux/subjects/matsci/xrd.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { fig } from '../ui/format.js';

const { PI, abs, asin, atan2, cos, floor, hypot, max, min, round, sin, sqrt } = Math;
const LO = 15;
const HI = 140;
const rad = (tt) => (tt * PI) / 360; // θ in radians from 2θ in degrees
const say = (N) => `(${FAMILY[N].join(' ')})`;
/** The angle 2θ at which this family's layers fall one wavelength out. */
const braggOf = (s) => (2 * asin((LAMBDA * sqrt(s.N)) / (2 * s.a)) * 180) / PI;

const scenarios = [
  { id: 'copper', short: 'Copper (111)', name: 'Copper, FCC: the (111) layers', struct: 'fcc', a: 0.3615, N: 3, tt: 43.32, given: '' },
  { id: 'coppertwo', short: 'Copper (100)', name: 'Copper, FCC: the (100) layers', struct: 'fcc', a: 0.3615, N: 1, tt: 24.6, given: '' },
  { id: 'iron', short: 'Iron (110)', name: 'Iron, BCC: the (110) layers', struct: 'bcc', a: 0.2866, N: 2, tt: 44.69, given: '' },
  { id: 'ironone', short: 'Iron (100)', name: 'Iron, BCC: the (100) layers', struct: 'bcc', a: 0.2866, N: 1, tt: 31.18, given: '' },
  { id: 'polonium', short: 'Polonium (100)', name: 'Polonium, simple cubic: the (100) layers', struct: 'sc', a: 0.3359, N: 1, tt: 26.51, given: '' },
  { id: 'aluminium', name: 'Aluminum, FCC: the (111) layers', struct: 'fcc', a: 0.4049, N: 3, tt: 38.47, given: '' },
];

const S = 3.3; // picture units for each nanometre
const TOP = -1.86; // the top layer
const LAM = LAMBDA * S;
const HUB = 0.12; // where the rays land
const AMP = 0.085;

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'angle between the beams, 2θ', unit: '°', at: [-2.75, 3.2], step: 20 }, y: { name: 'recorded', unit: '% of tallest', times: 100, at: [1.2, 3.05], n: 2 } });
  map.fit({ x: [LO, HI], y: [0, 1.15] }, true);
  const line = (o) => createLines(stage, { most: 900, ...o });
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  const ball = new THREE.SphereGeometry(0.085, 18, 12);
  const atoms = (color, n) => Array.from({ length: n }, () => stage.add(new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color }))));
  const lamp = stage.bead(0.14, M.yellow, false);
  const mark = stage.bead(0.12, M.yellow);
  return {
    stage, map, lamp, mark, turn: grip(lamp, 0.55), pick: grip(mark, 0.4),
    faint: line({ color: M.white, width: 1.4, opacity: 0.28, answer: true }), past: line({ color: M.yellow, width: 3, opacity: 1, answer: true }),
    drop: line({ color: M.yellow, width: 1.4, opacity: 0.45 }), layers: line({ color: M.blue, width: 1.4, opacity: 0.55 }), halves: line({ color: M.gold, width: 1.4, opacity: 0.55 }),
    corner: atoms(M.blue, 90), other: atoms(M.gold, 90),
    waves: [line({ color: M.blue, width: 2.4, opacity: 1 }), line({ color: M.gold, width: 2.4, opacity: 1 })],
    extra: line({ color: M.red, width: 6, opacity: 0.75, answer: true }), fronts: line({ color: M.white, width: 1.4, opacity: 0.5 }),
    peaks: Array.from({ length: 5 }, () => tag('', { rank: 5, answer: true })),
    tags: {
      tt: tag('', { cls: 'part live', rank: 9, given: true, color: CSS.yellow }), sum: tag('', { cls: 'part live', rank: 8, answer: true }),
      set: tag('', { rank: 7, given: true, color: CSS.blue }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
}

/** A wave along the ray that lands at depth y, drawn from one front to the other. Its phase counts the path so far. */
function ray(depth, theta, L) {
  const [c, s] = [cos(theta), sin(theta)];
  const far = L + depth * s; // from the front to the layer
  const y = TOP - depth;
  const n = max(24, round((far / LAM) * 14));
  const chain = (from, dir, start) => Array.from({ length: n + 1 }, (_, i) => {
    const t = (far * i) / n;
    const w = AMP * sin((2 * PI * (start + t)) / LAM);
    return [from[0] + dir[0] * t - dir[1] * w, from[1] + dir[1] * t + dir[0] * w, 0.15];
  });
  return [chain([HUB - far * c, y + far * s], [c, -s], 0), chain([HUB, y], [c, s], far)];
}

export default defineScene({
  id: 'xrd', exam: 'u1', title: 'X-ray', hint: 'Drag the lamp to turn the beam. Follow the red pieces of path. Then try other layers of the same crystal.', gapLimit: 1e-4, scenarios,
  scene: {
    views: { beam: { label: 'Beam', flat: true, dir: [0, 0, 1], at: [0, 0.02, 0], w: 3.62, h: 3.72 } },
    hand: {
      parts: (h) => [{ grip: h.turn, axis: 'xy', lamp: true }, { grip: h.pick, axis: 'x' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, at, part) {
        const tt = part.lamp ? (2 * atan2(max(0.01, at.y - TOP), max(0.05, HUB - at.x)) * 180) / PI : h.map.inv('x', at);
        const near = braggOf(s);
        // It settles on the peak when it is within a quarter of a degree of it.
        s.tt = abs(tt - near) < 0.25 ? near : round(5 * min(HI, max(LO, tt))) / 5;
      },
    },
  },
  sliders: [
    ['tt', 'Angle 2θ (°)', [LO, HI, 0.1], CSS.yellow],
    ['N', 'Layers, by h² + k² + l²', [1, 8, 1], CSS.blue],
    ['a', 'Cell edge a (nm)', [0.25, 0.45, 0.0005]],
  ],
  get: (s, key) => (key === 'tt' ? Number(s.tt.toFixed(2)) : s[key]),
  set(s, key, v) {
    // No three whole squares add up to 7.
    s[key] = key === 'N' && v === 7 ? (s.N === 8 ? 6 : 8) : v;
    s.run.playing = false;
  },
  note: 'Copper Kα X-rays, 0.154 nm. Layers and waves share one scale. Blue atoms sit at the cell’s corners and gold ones between, and they are the same element. Peak heights count only how many sets of planes share a spacing.',
  // Play turns the beam until the next layer’s wave is one wavelength behind.
  ...mover('tt', { from: LO, to: braggOf, watch: 9 }),
  sweep: () => ({ key: 'tt', lo: LO, hi: HI }),
  compute(s) {
    const peaks = heights(s);
    const hkl = FAMILY[s.N];
    const d = s.a / sqrt(s.N);
    const extra = extraPath(d, rad(s.tt));
    return { peaks, first: peaks[0], present: (h, k, l) => allowed(s.struct, h, k, l), hkl, d, extra, waves: extra / LAMBDA, bragg: braggOf(s), half: between(s.struct, hkl) > 0.4, height: pattern(peaks, s.tt) };
  },
  verify(s, c) {
    const two = xrdChecked(s);
    const same = two.peaks.length === c.peaks.length && two.peaks.every((p, i) => abs(p.rel - c.peaks[i].rel) < 1e-9);
    const missing = structureFactor(s.struct, ...c.hkl) < 1e-9;
    return max(two.gap, same && missing === c.half ? 0 : 1, abs(extraPathByRays(c.d, rad(s.tt)) - c.extra) / c.extra);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, map, tags } = h;
    map.face(ctx);
    const put = (t, words, x, y, on = true) => { stage.say(t, words); t.position.set(x, y, 0.4); stage.show(t, on); };

    // The pattern: bright up to this angle, faint beyond.
    const key = `${s.struct}${s.a}`;
    if (h.key !== key) {
      h.key = key;
      h.trace = Array.from({ length: 751 }, (_, i) => { const tt = LO + ((HI - LO) * i) / 750; return [map.X(tt), map.Y(pattern(c.peaks, tt)), 0.06]; });
      h.faint.draw(h.trace);
    }
    const X = map.X(s.tt);
    h.past.draw([...h.trace.filter((p) => p[0] < X), [X, map.Y(c.height), 0.08]]);
    h.mark.position.set(X, map.Y(c.height), 0.3);
    h.drop.draw([[X, map.at.y[0], 0.04], [X, map.Y(c.height), 0.04]]);
    let last = -9;
    h.peaks.forEach((t, i) => {
      const p = c.peaks[i];
      const x = p ? map.X(p.tt) : 0;
      const on = !!p && p.tt < HI && x - last > 0.75;
      if (on) last = x;
      put(t, p ? `(${p.hkl.split(',')[0].split('').join(' ')})` : '', x, p ? map.Y(p.rel) + 0.2 : 0, on);
    });

    // The layers, to scale.
    const D = c.d * S;
    const rows = min(6, floor(1.36 / D + 1e-6) + 1);
    const wide = [-2.95, 3.2];
    const at = (y) => [[wide[0], y, 0], [wide[1], y, 0]];
    const ys = Array.from({ length: rows }, (_, j) => TOP - j * D);
    const mids = c.half ? ys.map((y) => y - D / 2).filter((y) => y > -3.24) : [];
    h.layers.draw(...ys.map(at));
    h.halves.draw(...mids.map(at));
    const step = 0.55;
    const fill = (balls, rowsAt, shift) => balls.forEach((o, i) => {
      const [j, q] = [floor(i / 11), i % 11];
      o.visible = j < rowsAt.length;
      if (o.visible) o.position.set(HUB + (q - 5) * step + shift, rowsAt[j], 0.05);
    });
    fill(h.corner, ys, 0);
    fill(h.other, mids, step / 2);
    // Where every atom of the cell lies on the layers, the other atoms share them.
    const theta = rad(s.tt);
    const [cs, sn] = [cos(theta), sin(theta)];
    const L = min(2.75 / cs, 1.42 / sn);
    h.waves[0].draw(...ray(0, theta, L), ...ray(D, theta, L));
    h.waves[1].draw(...(c.half ? ray(D / 2, theta, L) : []));
    // The extra path: from the foot of the top ray's front to the next layer, and out again.
    const y = TOP - D;
    const more = D * sn;
    h.extra.draw([[HUB - more * cs, y + more * sn, 0.1], [HUB, y, 0.1], [HUB + more * cs, y + more * sn, 0.1]]);
    const front = (dir) => { const e = [HUB + dir * L * cs, TOP + L * sn]; const q = max(D * cs + 0.16, 0.3); return [[e[0] - dir * 0.16 * sn, e[1] + 0.16 * cs, 0.1], [e[0] + dir * q * sn, e[1] - q * cs, 0.1]]; };
    h.fronts.draw(front(-1), front(1), [[HUB, TOP, 0.12], [HUB - more * cs, y + more * sn, 0.12]], [[HUB, TOP, 0.12], [HUB + more * cs, y + more * sn, 0.12]]);
    h.lamp.position.set(HUB - L * cs, TOP + L * sn, 0.3);
    h.turn.visible = h.pick.visible = !ctx.blind;

    put(tags.tt, `2θ = ${fig(s.tt)}°`, min(2.5, max(-2, X + (X > 2 ? -0.95 : 0.95))), map.at.y[1] + 0.3);
    const whole = abs(c.waves - round(c.waves)) < 0.03 && c.waves > 0.5;
    const word = whole ? (c.half && round(c.waves) % 2 ? 'gold waves cancel blue' : 'in step') : 'out of step';
    put(tags.sum, `path + ${fig(c.waves)} λ: ${word}`, 0.15, -0.14);
    tags.sum.element.style.color = whole && word === 'in step' ? 'var(--green)' : 'var(--red)';
    put(tags.set, `${say(s.N)} layers, ${NAMES[s.struct].toLowerCase()}`, 0.15, -3.45);
    put(tags.hint, 'Drag the lamp', 1.8, 0.3, h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`\textcolor{#fc6255}{2d\sin\theta}=n\lambda`, String.raw`d=\frac{a}{\sqrt{h^2+k^2+l^2}}`],
  liveRows(s, c) {
    return total('extra path', `${fig(c.extra)} nm = ${fig(c.waves)} λ`, CSS.red)
      + term(`spacing of ${say(s.N)}`, `${fig(c.d)} nm`, CSS.blue) + term('one λ behind at', `${fig(c.bragg)}°`)
      + term('peak there', c.half ? 'none' : 'yes') + term('first peak of the pattern', `(${c.first.hkl.split('').join(' ')}), ${fig(c.first.tt)}°`);
  },
  coach(s, c) {
    const near = abs(c.waves - 1) < 0.03;
    if (near && c.half) return { title: 'No peak here', body: `The blue layers are one wavelength apart in path, so their waves agree. The gold atoms lie half way between, so theirs are half a wavelength off. There are as many of them, and the two cancel. ${s.struct.toUpperCase()} never shows a ${say(s.N)} peak.` };
    if (near) return { title: 'Every layer in step', body: `The wave from each layer is one whole wavelength behind the one above. Thousands of layers add up, and a peak stands at ${fig(c.bragg)}°.` };
    if (c.waves > 0.5 && abs(c.waves - round(c.waves)) < 0.03) return { title: 'In step again', body: `Now each layer is ${round(c.waves)} wavelengths behind. The same angle belongs to planes ${round(c.waves)} times closer, so it is usually counted as their first peak.` };
    return { title: 'Out of step', body: `Each layer’s wave is ${fig(c.waves)} wavelengths behind the one above. Over many layers they cover every phase and cancel, so almost nothing reaches the detector. A crystal is not a mirror.` };
  },
});
