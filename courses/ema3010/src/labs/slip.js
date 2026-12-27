/**
 * Slip: a single crystal pulled along its axis, cut into the slabs that slide over each other. In the first scenarios
 * the learner turns one slip plane by its normal. In the copper crystal the whole lattice turns, and of its twelve
 * slip systems the one that carries the most shear is the one that moves.
 *
 * Shows that yield is a matter of shear on a plane and not of pull: τ = σ cos φ cos λ. The third axis carries the slip
 * direction, which need not lie in the plane of the picture. The product of cosines is checked by turning the stress
 * tensor into each system's own frame (packages/subjects/src/matsci/slip.js).
 */
import { pullIn, schmid, schmidAll, schmidAllByTensor } from '@flux/subjects/matsci/slip.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { fig } from '../ui/format.js';

const { PI, abs, acos, atan2, ceil, cos, hypot, max, min, round, sin } = Math;
const rad = (x) => (x * PI) / 180;
const deg = (x) => (x * 180) / PI;
const one = { mode: 'one', psi: 0, tilt: 0, turn: 0, sigma: 2.2, tauC: 1, pull: 1 };
const many = { ...one, mode: 'fcc', phi: 45, sigma: 2.4 };
const scenarios = [
  { id: 'fortyfive', short: 'Plane at 45°', name: 'One slip plane at 45°', ...one, phi: 45 },
  { id: 'steep', short: 'Plane at 80°', name: 'Its normal 80° from the pull', ...one, phi: 80 },
  { id: 'flat', name: 'Its normal 10° from the pull', ...one, phi: 10 },
  { id: 'twisted', short: 'Direction turned', name: 'The slip direction turned 60° in the plane', ...one, phi: 45, psi: 60 },
  { id: 'copper', short: 'Copper crystal', name: 'A copper crystal with all twelve slip systems', ...many, tilt: 36.7, turn: 26.57 },
  { id: 'corner', short: 'Pulled at a corner', name: 'Copper pulled along [1 1 1]', ...many, tilt: deg(acos(1 / Math.sqrt(3))), turn: 45 },
];

const [R, H, GAP] = [0.66, 1.75, 0.4];
const MOST = 14;
const OCT = { x: 1.55, y: -0.1, r: 1.25 };
const index = (v) => v.map((x) => (x < 0 ? `−${-x}` : String(x))).join(' ');

/** The crystal's axes as the picture shows them: the pull is up, and [0 0 1] leans to the right by `tilt`. */
function axesOf(tilt, turn) {
  const up = pullIn(tilt, turn);
  const right = [-cos(rad(tilt)) * cos(rad(turn)), -cos(rad(tilt)) * sin(rad(turn)), sin(rad(tilt))];
  const near = [right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0]];
  return (v) => [right, up, near].map((e) => e[0] * v[0] + e[1] * v[1] + e[2] * v[2]);
}

const [ROUND, RINGS] = [64, 10];
/** One slab of the round bar, between the planes n·r = q0 and q1. Its two faces and its rim, all clipped to the bar's ends. */
function slabGeometry(geo, n, q0, q1) {
  const ny = max(0.02, n[1]);
  const y = (x, z, q) => min(H, max(-H, (q - n[0] * x - n[2] * z) / ny));
  const out = [];
  // Past the bar's end a slab has no thickness, and nothing is drawn there.
  const solid = (...ps) => ps.some((p) => abs(y(p[0], p[2], q1) - y(p[0], p[2], q0)) > 1e-4);
  const add = (a, b, c) => { if (solid(a, b, c)) out.push(...a, ...b, ...c); };
  const at = (i, r, q) => { const a = (2 * PI * i) / ROUND; const [x, z] = [r * cos(a), r * sin(a)]; return [x, y(x, z, q), z]; };
  for (let i = 0; i < ROUND; i++) {
    const [a, b, c, d] = [at(i, R, q0), at(i + 1, R, q0), at(i, R, q1), at(i + 1, R, q1)];
    add(a, c, b);
    add(b, c, d);
    for (const q of [q0, q1]) for (let k = 0; k < RINGS; k++) {
      const [e, f, g, h] = [at(i, (R * k) / RINGS, q), at(i + 1, (R * k) / RINGS, q), at(i, (R * (k + 1)) / RINGS, q), at(i + 1, (R * (k + 1)) / RINGS, q)];
      add(e, g, f);
      add(f, g, h);
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
}

function build(ctx) {
  const stage = createStage(ctx);
  const line = (o) => createLines(stage, { most: 120, ...o });
  const over = (l, order = 4) => { Object.assign(l.o.material, { depthTest: false, transparent: true }); l.o.renderOrder = order; return l; };
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  const paint = [M.blueD, M.blueE].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide, flatShading: true }));
  const slabs = Array.from({ length: MOST }, (_, i) => stage.add(new THREE.Mesh(new THREE.BufferGeometry(), paint[i % 2])));
  for (const o of slabs) o.frustumCulled = false;
  const bead = stage.bead(0.14, M.yellow, false);
  Object.assign(bead.material, { depthTest: false, transparent: true });
  bead.renderOrder = 6;
  const face = new THREE.MeshBasicMaterial({ color: M.green, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
  const lit = stage.add(new THREE.Mesh(new THREE.BufferGeometry(), face), true);
  const plain = stage.add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: M.white, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false })));
  return {
    stage, slabs, bead, hold: grip(bead, 0.42), lit, plain,
    normal: over(line({ color: M.yellow, width: 2.6, opacity: 1 })), along: over(line({ color: M.gold, width: 5, opacity: 1 })), found: over(line({ color: M.gold, width: 5, opacity: 1, answer: true })),
    arcs: [over(line({ color: M.yellow, width: 2, opacity: 0.9 })), over(line({ color: M.gold, width: 2, opacity: 0.9 }))],
    pull: over(line({ color: M.white, width: 1.4, opacity: 0.6 }), 3), rim: over(line({ color: M.green, width: 2.6, opacity: 0.9 }), 3), edges: line({ color: M.white, width: 1.8, opacity: 0.7 }),
    arrows: [1, -1].map(() => stage.force(M.white, 'var(--text)', 7)),
    tags: {
      state: tag('', { cls: 'part live', rank: 9, answer: true }), tau: tag('', { cls: 'part live', rank: 8, answer: true, color: CSS.green }),
      phi: tag('', { rank: 7, given: true, color: CSS.yellow }), lam: tag('', { rank: 6, answer: true, color: CSS.gold }), sys: tag('', { rank: 7, answer: true, color: CSS.green }),
      axis: tag('[0 0 1]', { rank: 6, given: true, color: CSS.yellow }), sigma: tag('', { rank: 7, given: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'slip', exam: 'u6', title: 'Slip', hint: 'Drag the yellow bead to turn the slip plane under a steady pull. Then open the copper crystal and turn all of it.', gapLimit: 1e-9, scenarios,
  scene: {
    views: {
      crystal: { label: 'Crystal', dir: [0.42, 0.3, 1], at: [0, 0, 0], w: 3.05, h: 3.35 },
      side: { label: 'Side on', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 3.05, h: 3.35 },
    },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'xy' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
        s.pull = 1;
      },
      move(s, h, at) {
        const c = s.mode === 'fcc' ? [OCT.x, OCT.y] : [0, 0];
        const a = min(90, max(0, round(deg(atan2(max(0, at.x - c[0]), at.y - c[1])))));
        s[s.mode === 'fcc' ? 'tilt' : 'phi'] = a;
      },
    },
  },
  sliders: [
    ['phi', 'φ, from the pull to the plane’s normal (°)', [0, 90, 1], CSS.yellow],
    ['psi', 'Slip direction turned within the plane (°)', [0, 90, 1], CSS.gold],
    ['tilt', '[0 0 1] leans from the pull by (°)', [0, 90, 1], CSS.yellow],
    ['turn', 'Crystal turned about its [0 0 1] by (°)', [0, 90, 1]],
    ['sigma', 'Pull σ (MPa)', [0.2, 10, 0.1]],
    ['tauC', 'Shear that starts slip (MPa)', [0.2, 5, 0.1], CSS.green],
  ],
  hidden: (s, key) => (s.mode === 'fcc' ? key === 'phi' || key === 'psi' : key === 'tilt' || key === 'turn'),
  set(s, key, v) {
    s[key] = v;
    s.pull = 1;
    s.run.playing = false;
  },
  note: 'A crystal of a pure metal starts to slip at a shear of about 1 MPa. The slabs are drawn thick, and how far they slide is chosen. In a real crystal the steps are a few hundred atoms high.',
  // Play raises the pull from nothing.
  ...mover('pull', { from: 0, to: 1, watch: 5 }),
  sweep: (s) => (s.mode === 'fcc' ? { key: 'tilt', lo: 0, hi: 90 } : { key: 'phi', lo: 0, hi: 90 }),
  compute(s) {
    const sigma = s.sigma * s.pull;
    if (s.mode === 'fcc') {
      const p = pullIn(s.tilt, s.turn);
      const { best, shared } = schmidAll(p);
      const see = axesOf(s.tilt, s.turn);
      const [n, d] = [best.n, best.d].map((v) => { const w = see(v); return w[1] < 0 ? w.map((x) => -x) : w; });
      const sign = (v, w) => (w[1] * see(v)[1] < 0 ? v.map((x) => -x + 0) : v);
      const [phi, lambda] = [deg(acos(min(1, n[1]))), deg(acos(min(1, d[1])))];
      return { m: best.m, tau: sigma * best.m, sigmaY: s.tauC / best.m, slips: sigma * best.m >= s.tauC - 1e-9, phi, lambda, n, d, sigma, shared, plane: sign(best.plane, n), dir: sign(best.dir, d) };
    }
    const r = schmid({ phi: s.phi, psi: s.psi, sigma, tauC: s.tauC });
    const [f, q] = [rad(s.phi), rad(s.psi)];
    return { m: r.m, tau: r.tau, sigmaY: r.m > 1e-9 ? r.sigmaY : null, slips: r.slips && r.m > 1e-9, phi: s.phi, lambda: r.lambda, n: [sin(f), cos(f), 0], d: [-cos(f) * cos(q), sin(f) * cos(q), sin(q)], sigma, shared: 1 };
  },
  verify(s, c) {
    if (s.mode === 'fcc') return abs(schmidAllByTensor(pullIn(s.tilt, s.turn)) - c.m);
    const { tauTensor } = schmid({ phi: s.phi, psi: s.psi, sigma: c.sigma, tauC: s.tauC });
    return abs(tauTensor - c.tau) / max(1, c.sigma);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const fcc = s.mode === 'fcc';
    const X0 = fcc ? -1.35 : 0;
    // While a problem is open the crystal shows neither which system moved nor whether it did.
    const n = fcc && ctx.blind ? [0, 1, 0] : c.n;
    const key = `${n.map((v) => v.toFixed(4))}`;
    const reach = H * n[1] + R * hypot(n[0], n[2]);
    const K = min(MOST / 2 - 1, ceil(reach / GAP - 0.5));
    if (h.key !== key) {
      h.key = key;
      h.slabs.forEach((o, i) => {
        const k = i - MOST / 2;
        o.visible = abs(k) <= K;
        if (o.visible) slabGeometry(o.geometry, n, (k - 0.5) * GAP + 0.004, (k + 0.5) * GAP - 0.004);
        o.geometry.computeBoundingSphere();
      });
    }
    // Slip has no end once it starts. The drawing stops it at a chosen step.
    const over = c.slips && !ctx.blind ? min(0.17, 0.035 + 0.6 * (c.tau / s.tauC - 1)) : 0;
    h.slabs.forEach((o, i) => { const k = i - MOST / 2; o.position.set(X0 + k * over * c.d[0], k * over * c.d[1], k * over * c.d[2]); });
    const at = (v, r, x = X0, y = 0) => [x + r * v[0], y + r * v[1], r * v[2]];

    // The slip plane through the middle, its normal and its direction.
    const u = c.d;
    const w = [c.n[1] * u[2] - c.n[2] * u[1], c.n[2] * u[0] - c.n[0] * u[2], c.n[0] * u[1] - c.n[1] * u[0]];
    const ring = Array.from({ length: 49 }, (_, i) => {
      const a = (2 * PI * i) / 48;
      const v = [0, 1, 2].map((j) => cos(a) * u[j] + sin(a) * w[j]);
      const q = min(H / max(1e-6, abs(v[1])), R / max(1e-6, hypot(v[0], v[2])));
      return at(v, q);
    });
    h.rim.draw(...(fcc ? [] : [ring]));
    h.pull.draw([[X0, -H - 0.1, 0], [X0, H + 0.1, 0]]);
    const tip = at(c.n, 1.45);
    h.normal.draw(...(fcc ? [] : [[[X0, 0, 0], tip]]));
    const len = min(1.2, H / max(1e-6, abs(u[1])), R / max(1e-6, hypot(u[0], u[2])) + 0.25);
    h.along.draw(...(fcc ? [] : [[[X0, 0, 0], at(u, len)]]));
    const between = (a, b, r) => Array.from({ length: 21 }, (_, i) => { const v = [0, 1, 2].map((j) => a[j] * (1 - i / 20) + b[j] * (i / 20)); const l = hypot(...v) || 1; return at(v.map((x) => x / l), r); });
    h.arcs[0].draw(...(fcc ? [] : [between([0, 1, 0], c.n, 0.95)]));
    h.arcs[1].draw(...(fcc ? [] : [between([0, 1, 0], u, 0.5)]));

    // The octahedron: its eight faces are the four {1 1 1} planes, and its edges the ⟨1 1 0⟩ directions.
    const see = axesOf(s.tilt, s.turn);
    const O = (v) => at(see(v), OCT.r, OCT.x, OCT.y);
    const corners = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const faceOf = (p, sg) => corners.map((e, i) => O(e.map((x) => x * p[i] * sg)));
    h.lit.visible = fcc;
    h.plain.visible = fcc;
    if (fcc) {
      const all = [];
      for (const a of [1, -1]) for (const b of [1, -1]) for (const q of [1, -1]) all.push(...faceOf([a, b, q], 1).flat());
      h.plain.geometry.setAttribute('position', new THREE.Float32BufferAttribute(all, 3));
      h.plain.geometry.computeBoundingSphere();
      h.lit.geometry.setAttribute('position', new THREE.Float32BufferAttribute([...faceOf(c.plane, 1), ...faceOf(c.plane, -1)].flat(), 3));
      h.lit.geometry.computeBoundingSphere();
      const list = [];
      for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) for (const a of [1, -1]) for (const b of [1, -1]) list.push([O(corners[i].map((x) => a * x)), O(corners[j].map((x) => b * x))]);
      h.edges.draw(...list);
      // The edge of the lit face that runs along the slip direction.
      const [i, j] = c.dir.map((x, k) => (x ? k : -1)).filter((k) => k >= 0);
      const f = faceOf(c.plane, 1);
      const g = faceOf(c.plane, -1);
      h.found.draw([f[i], f[j]], [g[i], g[j]]);
    } else {
      h.edges.draw();
      h.found.draw();
    }
    h.bead.position.set(...(fcc ? O([0, 0, 1]) : tip));
    h.hold.visible = !ctx.blind;

    const long = 0.2 + 0.5 * min(1, c.sigma / 4);
    const edge = H + K * over * u[1];
    h.arrows.forEach((a, i) => {
      const d = i ? -1 : 1;
      const x = X0 + d * K * over * u[0];
      a.set(new THREE.Vector3(x, d * (edge + 0.1), d * K * over * u[2]), new THREE.Vector3(0, d, 0), c.sigma > 0.02 ? long : 0, '');
      stage.show(a.label, false);
    });
    const put = (t, words, p, on = true) => { stage.say(t, words); t.position.set(...p); stage.show(t, on); };
    put(tags.sigma, `pull ${fig(c.sigma)} MPa`, [X0 + 0.95, edge + 0.62, 0]);
    put(tags.phi, `φ = ${fig(c.phi)}°`, at(between([0, 1, 0], c.n, 1)[10].map((v, i) => v - [X0, 0, 0][i]), 1.32), !fcc && c.phi > 12);
    put(tags.lam, `λ = ${fig(c.lambda)}°`, [X0 - 1.25, 0.55, 0], !fcc);
    put(tags.axis, '[0 0 1]', O([0, 0, 1.24]), fcc);
    put(tags.sys, fcc ? `(${index(c.plane)}) [${index(c.dir)}]` : '', [OCT.x, OCT.y - 1.72, 0], fcc);
    put(tags.tau, `shear ${fig(c.tau)} of ${fig(s.tauC)} MPa`, [fcc ? 0.4 : 1.35, -H - (fcc ? 0.95 : 0.72), 0]);
    put(tags.state, c.slips ? 'slips' : 'holds', [fcc ? X0 : -1.4, -H - (fcc ? 1.15 : 0.72), 0]);
    tags.state.element.style.color = c.slips ? 'var(--red)' : 'var(--green)';
    put(tags.hint, 'Drag the yellow bead', fcc ? [OCT.x, 2.1, 0] : [2.05, -1.2, 0], h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`\textcolor{#83c167}{\tau}=\sigma\cos\textcolor{#f4d345}{\phi}\,\cos\textcolor{#f0ac5f}{\lambda}`, String.raw`\text{slip when }\textcolor{#83c167}{\tau}\ge\tau_c`],
  liveRows(s, c) {
    return total('shear on the plane', `${fig(c.tau)} MPa`) + (s.mode === 'fcc' ? term('most loaded', `(${index(c.plane)}) [${index(c.dir)}]`, CSS.green) + term('systems that share it', c.shared) : '')
      + term('φ and λ', `${fig(c.phi)}°, ${fig(c.lambda)}°`) + term('cos φ cos λ', fig(c.m)) + term('pull that starts slip', c.sigmaY == null ? 'none does' : `${fig(c.sigmaY)} MPa`);
  },
  coach(s, c) {
    if (c.m < 1e-6) return { title: 'No shear at all', body: 'The pull is square to the slip plane, or square to the slip direction. However hard you pull, this plane carries no shear along its direction. The crystal would have to slip some other way, or break.' };
    if (s.mode === 'fcc') {
      const many = c.shared > 1 ? `${c.shared} of the twelve systems carry the same shear, so they all start together and get in each other’s way.` : 'One system carries more than the other eleven, so the crystal slides on it alone at first.';
      return { title: c.slips ? 'It slips on the most loaded system' : 'Even the most loaded system holds', body: `The eight faces are the four {1 1 1} planes and the edges are the ⟨1 1 0⟩ directions. ${many} This crystal yields at ${fig(c.sigmaY)} MPa. As it slips a real crystal also turns, which this lab leaves out.` };
    }
    if (!c.slips) return { title: 'Too little shear', body: `A pull of ${fig(c.sigma)} MPa puts ${fig(c.tau)} MPa of shear along the slip direction, and it needs ${fig(s.tauC)}. This crystal would yield at ${fig(c.sigmaY)} MPa.` };
    return { title: 'The slabs slide', body: `The shear along the slip direction is ${fig(c.tau)} MPa, past the ${fig(s.tauC)} MPa this crystal can hold. No plane does better than 45°, where the shear is half the pull. So no crystal of this metal yields below ${fig(2 * s.tauC)} MPa.` };
  },
});
