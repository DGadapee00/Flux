/**
 * Bond: two atoms under their own energy curve. The left atom sits at zero on the curve's axis, so the atom the
 * learner drags is always right below its point on the curve.
 *
 * Shows three things in one curve: its depth is the energy to part the atoms, its slope is the force on them, and
 * its curvature at the bottom is the stiffness, k = nmE₀/r₀². Two model wells of the same bond length make the
 * last point: the shallow one is twice as stiff. The closed forms are checked with none of them: bisection on the
 * force for r₀, the force integrated out to infinity for E₀, a central difference for k, and a walk along the
 * curve for the largest pull (packages/subjects/src/matsci/bonding.js).
 */
import { bond, ionicDepth, mie, strongest, strongestNumeric } from '@flux/subjects/matsci/bonding.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { fig } from '../ui/format.js';

const { abs, max, min, round, sign, sqrt } = Math;
/** The wells, by the exponents of their attraction and repulsion. */
export const SHAPES = { ionic: { n: 1, m: 9 }, lj: { n: 6, m: 12 }, wide: { n: 1, m: 3 }, narrow: { n: 2, m: 6 } };
/** The Na⁺Cl⁻ depth from Coulomb's law, (ke²/r₀)(1 − 1/9), to 0.001 eV. */
const NACL = Number(ionicDepth(2.36, 9).toFixed(3));
const LO = 0.82;
const HI = 2.95;

const scenarios = [
  { id: 'nacl', short: 'Ion pair', name: 'An Na⁺Cl⁻ ion pair', shape: 'ionic', r0: 2.36, E0: NACL, x: 1.4, end: 2.3, read: false, given: '' },
  { id: 'squeeze', short: 'Squeezed', name: 'The ion pair, squeezed', shape: 'ionic', r0: 2.36, E0: NACL, x: 0.85, end: 1, read: false, given: '' },
  { id: 'deep', short: 'Deep and wide', name: 'A deep, wide well', shape: 'wide', r0: 2.5, E0: 4, x: 1.2, end: 2.3, read: false, given: '' },
  { id: 'shallow', short: 'Shallow, narrow', name: 'A shallow, narrow well', shape: 'narrow', r0: 2.5, E0: 2, x: 1.2, end: 2.3, read: false, given: '' },
  { id: 'argon', short: 'Argon', name: 'Two argon atoms', shape: 'lj', r0: 3.82, E0: 0.0104, x: 1.15, end: 2.3, read: false, given: '' },
];

const Y = -1.62; // the atoms' height in the picture
const model = (s) => s.shape === 'wide' || s.shape === 'narrow';
/** The deepest well the picture must hold. The two model wells share one scale, so they can be compared. */
const deepest = (s) => (model(s) ? max(4, s.E0) : s.E0);

function atom(stage, color) {
  const o = stage.add(new THREE.Group());
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshStandardMaterial({ color, roughness: 0.55 }));
  const cloud = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, depthWrite: false }));
  core.scale.setScalar(0.42);
  cloud.position.z = -0.6;
  o.add(core, cloud);
  return o;
}

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'distance between the atoms', unit: 'Å', at: [-2.6, 3.15], n: 6 }, y: { name: 'energy', unit: 'eV', at: [0.42, 3.12], n: 6 } });
  const line = (o) => createLines(stage, { most: 420, ...o });
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  const right = atom(stage, M.yellow);
  const dot = stage.bead(0.13, M.yellow);
  return {
    stage, map, right, dot, left: atom(stage, M.blue), hold: grip(right, 1), pick: grip(dot, 0.4),
    zero: line({ color: M.white, width: 1.2, opacity: 0.35 }),
    curve: line({ color: M.white, width: 4, opacity: 1, answer: true }), given: line({ color: M.white, width: 4, opacity: 1 }),
    other: line({ color: M.grey, width: 2, opacity: 0.8, answer: true }), spring: line({ color: M.green, width: 2, opacity: 0.9, answer: true }),
    slope: line({ color: M.red, width: 3.4, opacity: 1, answer: true }), depth: line({ color: M.blue, width: 2.6, opacity: 1, answer: true }),
    drop: line({ color: M.yellow, width: 1.4, opacity: 0.5 }),
    push: [stage.force(M.red, CSS.red, 9), stage.force(M.red, CSS.red, 2)],
    tags: {
      r: tag('', { cls: 'part live', rank: 9, given: true, color: CSS.yellow }), E0: tag('', { rank: 8, answer: true, color: CSS.blue }),
      k: tag('', { rank: 5, answer: true, color: CSS.green }), other: tag('', { rank: 4, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
}

/** A list of points on a curve, kept inside the window. */
function trace(map, f, top, n = 200, lo = LO - 0.12, hi = 3) {
  const [a, b] = map.goal.x;
  const r0 = b / 3;
  const out = [];
  for (let i = 0; i <= n; i++) {
    const r = r0 * (lo + ((hi - lo) * i) / n);
    const U = f(r);
    if (r >= a && U <= top) out.push([map.X(r), map.Y(U), 0.08]);
  }
  return out;
}

export default defineScene({
  id: 'bond', exam: 'u1', title: 'Bond', hint: 'Drag the yellow atom away, then push it in. Watch the slope of the curve and the arrow on the atom together.', gapLimit: 1e-4, scenarios,
  scene: {
    views: { bond: { label: 'Bond', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 3.62, h: 3.72 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x' }, { grip: h.pick, axis: 'x' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, at) {
        const x = h.map.inv('x', at) / s.r0;
        // The atom settles at the bottom when it is let go near it.
        s.x = abs(x - 1) < 0.012 ? 1 : round(100 * min(HI, max(LO, x))) / 100;
      },
    },
  },
  sliders: [
    ['r', 'Distance between the atoms (Å)', (s) => [round(100 * LO * s.r0) / 100, round(100 * HI * s.r0) / 100, 0.01], CSS.yellow],
    ['E0', 'Depth of the well (eV)', [0.01, 10, 0.001], CSS.blue],
    ['r0', 'Bond length (Å)', [1, 5, 0.01]],
  ],
  // Reading the curve is the problem, so the lab does not print what it shows.
  hidden: (s, key) => s.read && key !== 'r',
  get: (s, key) => (key === 'r' ? Number((s.x * s.r0).toPrecision(4)) : s[key]),
  set(s, key, v) {
    if (key === 'r') s.x = v / s.r0;
    else s[key] = v;
    if (key === 'r') s.run.playing = false;
  },
  note: 'The energy is −A/rⁿ + B/rᵐ, a model with two powers of the distance. The atoms are drawings: their clouds touch at the bond length.',
  // Play carries the atom outward, over the bottom of the well and up the far side. A squeezed pair is pushed out to rest.
  ...mover('x', { from: LO, to: (s) => s.end, watch: 9 }),
  sweep: () => ({ key: 'x', lo: LO, hi: HI }),
  compute(s) {
    const { n, m } = SHAPES[s.shape];
    const b = bond({ E0: s.E0, r0: s.r0, n, m, r: s.x * s.r0 });
    const top = strongest(b);
    return { n, m, A: b.A, B: b.B, r: b.r, Ur: b.Ur, Fr: b.Fr, k: b.k, kN: b.kN, E0: b.E0, r0: b.r0, numeric: b.numeric, gap: b.gap, U: b.U, F: b.F, most: top.F, rMost: top.r, zone: abs(s.x - 1) < 0.004 ? 'rest' : s.x < 1 ? 'push' : 'pull' };
  },
  verify(s, c) {
    const two = strongestNumeric(c);
    return max(c.gap, abs(two.F - c.most) / c.most, abs(two.r - c.rMost) / c.rMost);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, map, tags } = h;
    const D = deepest(s);
    const top = 0.75 * D;
    // A jump to a well of another size is taken at once. Small changes glide.
    const jump = !h.D || max(D / h.D, h.D / D) > 3;
    h.D = D;
    map.fit({ x: [0, 3 * s.r0], y: [-1.45 * D, top] }, jump);
    const small = D < 0.1;
    if (h.small !== small) { h.small = small; map.label({ y: { unit: small ? 'meV' : 'eV', times: small ? 1000 : 1 } }); }
    map.face(ctx);
    const X = map.X(c.r);
    const size = 0.5 * (map.X(s.r0) - map.X(0));
    h.left.position.set(map.X(0), Y, 0);
    h.right.position.set(X, Y, 0);
    h.left.scale.setScalar(size);
    h.right.scale.setScalar(size);
    h.hold.visible = h.pick.visible = !ctx.blind;
    h.zero.draw([[map.X(0), map.Y(0), 0.03], [map.X(3 * s.r0), map.Y(0), 0.03]]);
    const path = trace(map, c.U, top);
    h.curve.draw(path);
    h.given.draw(...(s.read && ctx.blind ? [path] : []));
    // The other model well, for comparison at the same scale.
    const pair = model(s) && s.r0 === 2.5;
    const o = pair && (s.shape === 'wide' ? mie({ E0: 2, r0: 2.5, ...SHAPES.narrow }) : mie({ E0: 4, r0: 2.5, ...SHAPES.wide }));
    h.other.draw(...(pair ? [trace(map, o.U, top)] : []));
    // The matching spring: a parabola with the curvature of the well's bottom, broken into dashes.
    const wide = min(0.6, sqrt((2.7 * c.E0) / c.k) / s.r0);
    const u = (i) => { const r = s.r0 * (1 - wide + (2 * wide * i) / 48); return [map.X(r), map.Y(-c.E0 + 0.5 * c.k * (r - s.r0) ** 2), 0.05]; };
    h.spring.draw(...Array.from({ length: 24 }, (_, i) => [u(2 * i), u(2 * i + 1)]));
    h.depth.draw([[map.X(s.r0), map.Y(0), 0.1], [map.X(s.r0), map.Y(-c.E0), 0.1]]);
    // The force is minus this line's slope.
    const at = min(map.Y(c.Ur), map.at.y[1]);
    h.dot.position.set(X, at, 0.3);
    const rise = (-c.Fr * (map.Y(1) - map.Y(0))) / (map.X(1) - map.X(0));
    const run = 0.75 / Math.hypot(1, rise);
    h.slope.draw([[X - run, at - run * rise, 0.2], [X + run, at + run * rise, 0.2]]);
    h.drop.draw([[X, map.at.y[0], 0.02], [X, Y + size, 0.02]]);

    const len = abs(c.Fr) < 1e-3 * c.most ? 0 : min(1.25, 0.3 + 0.75 * sqrt(abs(c.Fr) / c.most));
    const low = Y - size - 0.28;
    const text = `${fig(abs(c.Fr))} eV/Å`;
    const way = sign(c.Fr);
    // Both arrows are the same length: each atom feels the same force, the opposite way.
    [[h.push[0], X, way], [h.push[1], map.X(0), -way]].forEach(([a, x, d], i) => {
      a.set(new THREE.Vector3(d < 0 ? x : x, low, 0.3), new THREE.Vector3(d || 1, 0, 0), len, i ? '' : text);
      if (!i) a.label.position.set(min(2.5, X + (len * d) / 2), low - 0.3, 0.3);
    });
    h.push[0].label.element.className = 'tag part live';
    stage.show(h.push[1].label, false);

    const put = (t, words, x, y, on = true) => { stage.say(t, words); t.position.set(x, y, 0.4); stage.show(t, on); };
    put(tags.r, `${fig(c.r)} Å`, (map.X(0) + X) / 2, Y - 0.68 * size);
    put(tags.E0, small ? `${fig(1000 * c.E0)} meV deep` : `${fig(c.E0)} eV deep`, map.X(s.r0) + 0.1, map.Y(-c.E0) - 0.24);
    put(tags.k, 'a spring', map.X(s.r0 * (1 + wide)) + 0.6, map.Y(-c.E0 + 0.5 * c.k * (wide * s.r0) ** 2), !pair);
    put(tags.other, s.shape === 'wide' ? 'the shallow, narrow well' : 'the deep, wide well', 1.75, s.shape === 'wide' ? map.Y(0) + 0.24 : map.Y(-3.3), !!pair && s.E0 !== o.E0);
    put(tags.hint, 'Drag the yellow atom', min(1.6, X + 0.2), low - 0.3, h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`U=-\frac{A}{r^n}+\frac{B}{r^m},\quad \textcolor{#fc6255}{F}=-\frac{dU}{dr}`, String.raw`\textcolor{#83c167}{k}=U''(r_0)=\frac{n\,m\,\textcolor{#58c4dd}{E_0}}{r_0^2}`],
  liveRows(s, c) {
    return total('energy here', `${fig(c.Ur)} eV`)
      + term('force on each atom', c.zone === 'rest' ? 'none' : `${fig(abs(c.Fr))} eV/Å ${c.Fr > 0 ? 'apart' : 'together'}`, CSS.red)
      + term('largest pull', `${fig(c.most)} eV/Å at ${fig(c.rMost)} Å`)
      + term('depth', `${fig(c.E0)} eV`, CSS.blue) + term(`stiffness, n = ${c.n}, m = ${c.m}`, `${fig(c.k)} eV/Å², ${fig(c.kN)} N/m`, CSS.green);
  },
  coach(s, c) {
    if (c.zone === 'rest') return { title: 'At the bottom, no force', body: `The curve is level here, so the pull and the push balance. Parting the atoms from here costs ${fig(c.E0)} eV. For a small stretch the bond acts as a spring of ${fig(c.kN)} N/m.` };
    if (c.zone === 'push') return { title: 'Too close: they push apart', body: `The clouds overlap and the curve is steep, so a small squeeze takes a large force: ${fig(abs(c.Fr))} eV/Å here. That is why solids barely compress.` };
    if (c.r < c.rMost) return { title: 'Stretched: they pull back', body: `The curve climbs, so the force points inward. It still grows with distance, up to ${fig(c.most)} eV/Å at ${fig(c.rMost)} Å.` };
    return { title: 'Past the largest pull', body: `The curve is getting flatter, so the pull fades as the atoms part. A steady load of more than ${fig(c.most)} eV/Å would have torn them apart. In a crystal each atom has many neighbours, so its numbers come from a sum over all of them.` };
  },
});
