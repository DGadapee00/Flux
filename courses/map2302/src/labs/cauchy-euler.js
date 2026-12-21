/** Shows where a Cauchy–Euler equation comes from: a pipe wall, where the distance to the axis is in
 * the equation. Closed solutions r^m and ln r; verify() steps the equation by RK4 across the wall
 * and checks both faces. */
import { integrate } from '@flux/subjects/math/ode.js';
import { defineScene, term, total } from '../scene/lab.js';
import { CSS, M, THREE, createStage, fatLine, grip, iron, markAnswer, updateFatLine } from '../scene/stage.js';
import { signed } from '../scene/phase.js';
import { niceStep } from '../scene/run.js';
import { fig } from '../ui/format.js';

const pipe = { a: 0.04, b: 0.08, r: 0.056, Ti: 300, To: 60, p: 4e7, E: 2e11, nu: 0.3, t: 0, grown: 1 };
const scenarios = [
  { id: 'heat', short: 'Temperature', name: 'Temperature through the wall', ...pipe, mode: 'heat' },
  { id: 'stretch', short: 'Stretch', name: 'How far pressure stretches the wall', ...pipe, mode: 'stretch' },
  { id: 'stress', short: 'Stress', name: 'Stress around the wall', ...pipe, mode: 'stress' },
];

/** T and its slope at r, from the two face temperatures: a double root, so 1 and ln r. */
export function temperature({ a, b, Ti, To }, r) {
  const C2 = (To - Ti) / Math.log(b / a);
  return { T: Ti + C2 * Math.log(r / a), slope: C2 / r, C1: Ti - C2 * Math.log(a), C2 };
}
/** The outward stretch u and the stresses at r under inside pressure p: roots 1 and −1. */
export function stretch({ a, b, p, E, nu }, r) {
  const A = (p * a * a) / (b * b - a * a);
  const B = A * b * b;
  const C1 = ((1 - nu) * A) / E;
  const C2 = ((1 + nu) * B) / E;
  return { u: C1 * r + C2 / r, slope: C1 - C2 / (r * r), hoop: A + B / (r * r), radial: A - B / (r * r), C1, C2 };
}
const KIND = {
  heat: { at: (s, r) => temperature(s, r).T, unit: '°C', times: 1, floor: (s) => Math.min(s.To, s.Ti), name: 'T' },
  stretch: { at: (s, r) => stretch(s, r).u, unit: 'µm', times: 1e6, floor: () => 0, name: 'u' },
  stress: { at: (s, r) => stretch(s, r).hoop, unit: 'MPa', times: 1e-6, floor: () => 0, name: 'σ' },
};

const OUT = 4.4; // scene radius of the outer face
const BASE = -1.7;
const NR = 28;
const NT = 72;
const turn = (i) => (i / NT) * 1.5 * Math.PI; // a quarter is cut away
const put = (r, y, a) => [r * Math.cos(a), y, -r * Math.sin(a)];

/** The steel itself: a flat ring with its quarter cut out. */
function ring() {
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NT * 24 * 3 + 36), 3));
  return shape;
}
function fillRing(geometry, a) {
  const q = [];
  const face = (p1, p2, p3, p4) => q.push(...p1, ...p2, ...p3, ...p1, ...p3, ...p4);
  const [lo, hi] = [BASE - 0.55, BASE - 0.02];
  for (let i = 0; i < NT; i++) {
    const [s, e] = [turn(i), turn(i + 1)];
    face(put(a, hi, s), put(OUT, hi, s), put(OUT, hi, e), put(a, hi, e));
    face(put(a, lo, s), put(a, hi, s), put(a, hi, e), put(a, lo, e));
    face(put(OUT, lo, s), put(OUT, lo, e), put(OUT, hi, e), put(OUT, hi, s));
    face(put(a, lo, s), put(a, lo, e), put(OUT, lo, e), put(OUT, lo, s));
  }
  for (const c of [0, 1.5 * Math.PI]) face(put(a, lo, c), put(OUT, lo, c), put(OUT, hi, c), put(a, hi, c));
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q), 3));
  geometry.computeVertexNormals();
}

function build(ctx) {
  const stage = createStage(ctx);
  const wall = stage.add(new THREE.Mesh(ring(), Object.assign(iron(), { side: THREE.DoubleSide, flatShading: true })));
  const index = [];
  for (let i = 0; i < NT; i++) for (let j = 0; j < NR; j++) {
    const p = i * (NR + 1) + j;
    index.push(p, p + 1, p + NR + 2, p, p + NR + 2, p + NR + 1);
  }
  const sheet = new THREE.BufferGeometry();
  sheet.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NT + 1) * (NR + 1) * 3), 3));
  sheet.setIndex(index);
  const skin = stage.add(new THREE.Mesh(sheet, new THREE.MeshBasicMaterial({ color: M.yellow, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false })), true);
  const line = (n, color, width, opacity = 1) => stage.add(fatLine(new Array(n * 3).fill(0), { color, width, opacity }), true);
  const ball = (color, r) => stage.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color })));
  const inner = ball(M.white, 0.15);
  const probe = ball(M.yellow, 0.15);
  markAnswer(probe);
  return {
    stage, wall, skin, inner, probe,
    contours: Array.from({ length: 9 }, () => line(NT + 1, M.yellow, 1.5, 0.45)),
    faces: [0, 1.5 * Math.PI].map((angle) => ({ angle, line: line(60, M.yellow, 5) })),
    posts: [0, 1].map(() => line(2, M.white, 1.3, 0.5)),
    drop: line(2, M.yellow, 1.5, 0.7),
    axis: stage.add(fatLine([0, BASE - 1, 0, 0, 2.6, 0], { color: M.white, width: 1.2, opacity: 0.35 })),
    axisTag: stage.tag('axis of the pipe', { cls: 'part', rank: 2, y: 2.8 }),
    innerGrip: grip(inner, 0.7),
    probeGrip: grip(probe, 0.6),
    tags: {
      inner: stage.tag('', { rank: 7 }),
      outer: stage.tag('', { rank: 6 }),
      probe: stage.tag('', { color: CSS.yellow, rank: 8, answer: true }),
    },
    ticks: Array.from({ length: 7 }, () => stage.tag('', { cls: 'tick', rank: 3 })),
    straight: line(2, M.white, 1.4, 0.5),
    straightTag: stage.tag('a flat wall', { cls: 'part', rank: 3, answer: true }),
    hint: stage.tag('Drag the inside up or down', { cls: 'hint', rank: 9 }),
    offered: true,
    top: 1,
    key: '',
  };
}

export default defineScene({
  id: 'cauchy-euler', exam: 'u2', title: 'Pipe wall', hint: 'Drag the inside of the wall up or down.', gapLimit: 1e-6, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.62, 0.62, 0.85], at: [0, -0.4, 0], w: 5.3, h: 4 },
      profile: { label: 'Through the wall', flat: true, dir: [0, 0, 1], at: [3.2, -0.3, 0], w: 2.4, h: 3 },
      above: { label: 'From above', flat: true, dir: [0, 1, 0.001], at: [0, 0, 0], w: 5, h: 4.9 },
    },
    hand: {
      parts: (h) => [{ grip: h.probeGrip, axis: 'x', probe: true }, { grip: h.innerGrip, axis: 'y' }],
      down(s, h) {
        h.offered = false;
        s.grown = 1;
        Object.assign(s.run, { playing: false, touched: true });
      },
      move(s, h, value, part) {
        if (part.probe) {
          s.r = Math.round(THREE.MathUtils.clamp((value / OUT) * s.b, s.a, s.b) * 2e3) / 2e3;
          return;
        }
        const f = THREE.MathUtils.clamp((value - BASE) / 3.4, 0, 1.15);
        if (s.mode === 'heat') s.Ti = Math.round((s.To + f * h.top) / 5) * 5;
        else s.p = Math.max(1, Math.round((s.p / 1e6) * ((f * h.top) / KIND[s.mode].at(s, s.a)))) * 1e6;
      },
    },
  },
  sliders: [
    ['Ti', 'Inside temperature (°C)', [60, 400, 5]],
    ['To', 'Outside temperature (°C)', [0, 200, 5]],
    ['p', 'Inside pressure (MPa)', [1, 80, 1]],
    ['b', 'Outside radius b (mm)', [45, 160, 1]],
    ['r', 'Look at radius r (mm)', (s) => [s.a * 1e3, s.b * 1e3, 0.5], CSS.yellow],
  ],
  get: (s, key) => Number((key === 'p' ? s.p / 1e6 : key === 'b' || key === 'r' ? s[key] * 1e3 : s[key]).toPrecision(6)),
  set(s, key, v) {
    s[key] = key === 'p' ? v * 1e6 : key === 'b' || key === 'r' ? v / 1e3 : v;
    if (key === 'b') s.r = Math.min(s.r, s.b);
  },
  hidden: (s, key) => (s.mode === 'heat' ? key === 'p' : key === 'Ti' || key === 'To'),
  note: 'Height above the steel is the value there. The inside radius is 40 mm.',
  tick(dt, s) {
    if (!s.run.playing) return false;
    s.grown = Math.min(1, s.grown + dt * s.run.rate * 0.6);
    if (s.grown === 1) s.run.playing = false;
    return true;
  },
  begin(s) {
    s.grown = 0;
  },
  replay(s) {
    if (s.grown === 1) s.grown = 0;
  },
  compute(s) {
    const T = temperature(s, s.r);
    const w = stretch(s, s.r);
    const heat = s.mode === 'heat';
    return { T: T.T, u: w.u, hoop: w.hoop, radial: w.radial, C1: heat ? T.C1 : w.C1, C2: heat ? T.C2 : w.C2, slope: heat ? T.slope : w.slope, y: KIND[s.mode].at(s, s.r) };
  },
  verify(s, c) {
    const heat = s.mode === 'heat';
    const first = heat ? temperature(s, s.a) : stretch(s, s.a);
    const f = heat ? (r, [, v]) => [v, -v / r] : (r, [u, v]) => [v, -v / r + u / (r * r)];
    const go = (r) => (r > s.a ? integrate(f, s.a, [heat ? first.T : first.u, first.slope], r, 2000).end : [heat ? first.T : first.u, first.slope]);
    const here = go(s.r);
    const out = go(s.b);
    if (heat) return Math.max(Math.abs(here[0] - c.T), Math.abs(out[0] - s.To)) / Math.max(1, Math.abs(s.Ti), Math.abs(s.To));
    // Hooke's law turns the stepped u into stress: −p at the inside face and none at the outside.
    const push = ([u, v], r) => (s.E / (1 - s.nu ** 2)) * (v + (s.nu * u) / r);
    const round = ([u, v], r) => (s.E / (1 - s.nu ** 2)) * (u / r + s.nu * v);
    return Math.max(Math.abs(here[0] / c.u - 1), Math.abs(round(here, s.r) - c.hoop) / c.hoop, Math.abs(push(out, s.b)) / s.p, Math.abs(push([first.u, first.slope], s.a) / -s.p - 1));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage } = h;
    const kind = KIND[s.mode];
    const floor = kind.floor(s);
    if (s.run.fresh) {
      h.top = Math.max(Math.abs(kind.at(s, s.a) - floor), Math.abs(kind.at(s, s.b) - floor), 1e-12);
      h.offered = true;
      s.run.fresh = false;
      h.key = '';
    }
    const R = (r) => (r / s.b) * OUT;
    const grown = ctx.blind ? 0 : s.grown;
    const height = (r) => BASE + (3.4 * grown * (kind.at(s, r) - floor)) / h.top;
    const key = [s.mode, s.a, s.b, s.Ti, s.To, s.p, grown, h.top].join();
    if (key !== h.key) {
      h.key = key;
      if (h.ringed !== s.a / s.b) {
        h.ringed = s.a / s.b;
        fillRing(h.wall.geometry, R(s.a));
      }
      const p = h.skin.geometry.attributes.position;
      const radii = Array.from({ length: NR + 1 }, (_, j) => s.a + (j / NR) * (s.b - s.a));
      const tall = radii.map(height);
      for (let i = 0; i <= NT; i++) radii.forEach((r, j) => p.setXYZ(i * (NR + 1) + j, ...put(R(r), tall[j], turn(i))));
      p.needsUpdate = true;
      h.skin.geometry.computeBoundingSphere();
      for (const f of h.faces) updateFatLine(f.line, new Float32Array(Array.from({ length: 60 }, (_, i) => {
        const r = s.a + (i / 59) * (s.b - s.a);
        return put(R(r), height(r), f.angle);
      }).flat()));
      // Circles at equal steps of the value. Where it changes slowly they stand further apart.
      const [hi, lo] = [kind.at(s, s.a), kind.at(s, s.b)];
      h.contours.forEach((o, i) => {
        const want = hi + (i / (h.contours.length - 1)) * (lo - hi);
        let [p1, p2] = [s.a, s.b];
        for (let j = 0; j < 40; j++) {
          const mid = (p1 + p2) / 2;
          if ((kind.at(s, mid) - want) * (hi - lo || 1) > 0) p1 = mid;
          else p2 = mid;
        }
        updateFatLine(o, new Float32Array(Array.from({ length: NT + 1 }, (_, j) => put(R(p1), height(p1) + 0.01, turn(j))).flat()));
      });
      h.posts.forEach((o, i) => updateFatLine(o, [R(i ? s.b : s.a), BASE, 0, R(i ? s.b : s.a), height(i ? s.b : s.a), 0]));
      updateFatLine(h.straight, [R(s.a), height(s.a), 0, OUT, height(s.b), 0]);
    }
    const looking = ctx.camera.position.clone().sub(ctx.controls.target).normalize();
    const side = looking.z > 0.985;
    const above = looking.y > 0.97;
    const heat = s.mode === 'heat';
    // Side on, only the cut face matters. The far side of the pipe would hide behind the panels.
    for (const o of [h.skin, ...h.contours, h.faces[1].line]) o.visible = !side;
    h.straight.visible = side && heat && grown === 1;
    stage.show(h.straightTag, h.straight.visible);
    const mid = (s.a + s.b) / 2;
    h.straightTag.position.set(R(mid) + 0.45, (height(s.a) + height(s.b)) / 2 + 0.3, 0);

    h.inner.position.set(R(s.a), height(s.a), 0);
    h.probe.position.set(R(s.r), height(s.r), 0);
    updateFatLine(h.drop, [R(s.r), BASE, 0, R(s.r), height(s.r), 0]);
    const text = (v) => `${fig(v * kind.times)} ${kind.unit}`;
    const now = (r) => text(floor + grown * (kind.at(s, r) - floor));
    stage.say(h.tags.inner, now(s.a));
    stage.say(h.tags.outer, now(s.b));
    const narrow = innerWidth < 600;
    // Below this width the panels leave no room beside the wall for the radius as well.
    stage.say(h.tags.probe, innerWidth < 1240 ? now(s.r) : `${now(s.r)} at ${fig(s.r * 1e3)} mm`);
    h.tags.inner.position.set(R(s.a) - 0.9, height(s.a) + 0.1, 0);
    h.tags.outer.position.set(OUT + 0.35, height(s.b) + 0.4, 0);
    h.tags.probe.position.set(R(s.r) + 1.35, height(s.r) + 0.35, 0);
    for (const o of Object.values(h.tags)) stage.show(o, !above);
    stage.show(h.axisTag, !above && !side);
    h.axis.visible = !above;
    const step = niceStep((s.b * 1e3) / 7);
    h.ticks.forEach((o, i) => {
      const r = Math.ceil((s.a * 1e3) / step) * step + i * step;
      stage.say(o, `${fig(r)} mm`);
      o.position.set(R(r / 1e3), BASE - (side || above ? 0.8 : 0.75), above ? 0.3 : 0.05);
      stage.show(o, r <= s.b * 1001);
    });
    h.hint.position.set(R(s.a) + (narrow ? 0.3 : 0), height(s.a) + (narrow ? 1.3 : 0.85), 0);
    stage.show(h.hint, h.offered && !ctx.blind && !above);
    return [];
  },
  law: (s) => (s.mode === 'heat' ? [String.raw`r^2T''+rT'=0`, String.raw`m^2=0\ \Rightarrow\ T=C_1+C_2\ln r`] : [String.raw`r^2u''+ru'-u=0`, String.raw`m^2-1=0\ \Rightarrow\ u=C_1r+\dfrac{C_2}{r}`]),
  liveRows: (s, c) => (s.mode === 'heat'
    ? term('inside T(a)', `${fig(s.Ti)} °C`) + term('outside T(b)', `${fig(s.To)} °C`) + total(`T at ${fig(s.r * 1e3)} mm`, `${signed(c.T)} °C`) + term('slope there', `${signed(c.slope / 1e3)} °C per mm`) + term('C₂', `${signed(c.C2)} °C`)
    : term('pressure inside', `${fig(s.p / 1e6)} MPa`) + total(`stretch u at ${fig(s.r * 1e3)} mm`, `${signed(c.u * 1e6)} µm`) + term('stress around', `${signed(c.hoop / 1e6)} MPa`) + term('stress through', `${signed(c.radial / 1e6)} MPa`)),
  coach: (s) => (s.mode === 'heat'
    ? { title: 'Why the logarithm', body: 'The same heat crosses every circle. Outer circles are longer, so each needs a gentler slope. A slope that falls as 1/r adds up to ln r.' }
    : s.mode === 'stretch' ? { title: 'Two powers of r', body: 'C₁r is a wall that grows evenly. C₂/r fades outward from the hole. The two pressures at the faces fix how much of each there is.' } : { title: 'The inside carries the most', body: 'Stress follows from u and its slope. It is largest at the inside face, so making the wall thicker helps less and less.' }),
});
