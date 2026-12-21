/** Shows how a machine on a mount answers its drive at every speed, and how any force is a row of
 * pushes. Closed forced responses and the variation-of-parameters integral; verify() steps the
 * equation by RK4 with its energy account. */
import { forcedOscillator } from '@flux/subjects/math/oscillator.js';
import { defineScene, term, total } from '../scene/lab.js';
import { CSS, M, THREE, coil, createStage, fatLine, grip, iron, smooth, steel, updateFatLine } from '../scene/stage.js';
import { signed, steady } from '../scene/phase.js';
import { advance, at, niceStep, pace, rebase } from '../scene/run.js';
import { PUSHES, ends, force, isPushes, lasts, moments, parts, respond, table } from '../scene/pushes.js';
import { checkMotion } from '../scene/verify.js';
import { fig } from '../ui/format.js';

const w0 = (s) => Math.sqrt(s.k / s.m);
const model = {
  exact: (s, t) => forcedOscillator(s.m, s.c, s.k, s.F * Math.cos(s.phi), -s.F * Math.sin(s.phi), s.w, s.x0, s.v0, t),
  carry(s, dt) {
    s.phi = (s.phi + s.w * dt) % (2 * Math.PI);
  },
};
const drive = (s, t) => (isPushes(s) ? force(s, t) : s.F * Math.cos(s.w * t + s.phi));
const response = (s, t) => (isPushes(s) ? respond(s, t) : model.exact(s, t));

const mount = { m: 64, c: 320, k: 40000, F: 80, F1: 0, F0: 0, w: 15, phi: 0, t0: 0, x0: 0, v0: 0, t: 0.5, mode: 'sinusoid' };
const unit = { ...mount, m: 1, c: 2, k: 1, F: 1 };
const scenarios = [
  { id: 'damped', short: 'Light', name: 'Light damping', ...mount },
  { id: 'heavy', short: 'Heavy', name: 'Heavy damping, no peak', ...mount, c: 2400 },
  { id: 'pure', short: 'None', name: 'No damping, driven at ω₀', ...mount, c: 0, w: 25 },
  { id: 'record', short: 'Any force', name: 'A force recorded in a test', ...mount, mode: 'record', D: 0.3, samples: [40, 130, 250, 320, 260, 120, -40, -130, -110, -50, -10, 0], t: 0.3 },
  { id: 'exponential', short: 'Fading', name: 'A force that fades as e^(−t)', ...unit, w: -1, t: 2, mode: 'exponential' },
  { id: 'polynomial', short: 'Rising', name: 'A force 2t² + t + 3', ...unit, c: 0, k: 4, F: 2, F1: 1, F0: 3, x0: 0.5, v0: 0.25, t: 1, mode: 'polynomial' },
  { id: 'secant', name: 'y″ + y = sec t', ...unit, c: 0, t: 1.2, mode: 'secant' },
  { id: 'repeated', name: 'y″ − 2y′ + y = eᵗ/t', ...unit, c: -2, t0: 1, t: 2, mode: 'repeated' },
];

const T0 = -9;
const T1 = 6;
const Z = 4;
const SLAB = -5;
const space = { label: '3D', dir: [0.66, 0.42, 0.7], at: [-1.3, -0.5, 0], w: 6.7, h: 5.3 };
const graph = { label: 'Time graph', flat: true, dir: [0, 0, 1], at: [(T0 + T1) / 2, -0.5, 0], w: 8.1, h: 5.3 };
const SPEEDS = { space, graph, curve: { label: 'Resonance curve', flat: true, dir: [-1, 0, 0], at: [0, -0.5, 0], w: 5, h: 5.3 } };
const PUSHED = { space: { ...space, dir: [0.42, 0.42, 0.8], at: [-1.9, -0.7, 1], w: 7.9, h: 5.4 }, graph, curve: { label: 'Each push', flat: true, dir: [-1, 0, 0], at: [0, -0.5, 0.4], w: 5.3, h: 5.3 } };
const length = (step) => (step < 0.004 ? { unit: 'mm', times: 1e3 } : step < 0.06 ? { unit: 'cm', times: 100 } : { unit: 'm', times: 1 });

function build(ctx) {
  const stage = createStage(ctx);
  const floor = stage.plane([T0, T1], [-Z, Z], (a, b) => [a, 0, b]);
  const wall = stage.plane([T0, T1], [-4, 4], (a, b) => [a, b, 0]);
  const face = stage.plane([-Z, Z], [-4, 4], (a, b) => [0, b, a]);
  const axes = [[T0, 0, 0, T1, 0, 0], [0, -4, 0, 0, 4, 0], [0, 0, -Z, 0, 0, Z]].map(stage.axis);
  const name = (text, color, x, y, z) => stage.tag(text, { cls: 'name', rank: 8, color, x, y, z });
  const tick = (rank) => stage.tag('', { cls: 'tick', rank });
  const fan = Array.from({ length: 16 }, () => stage.strand(60, (f) => 0.6 * (1 - f) ** 1.3, { width: 1.8, color: M.white }));

  const machine = stage.add(new THREE.Group());
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), steel());
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.86, 40), iron());
  drum.rotation.z = Math.PI / 2;
  const weight = [-1, 1].map((side) => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), new THREE.MeshBasicMaterial({ color: M.gold }));
    o.userData.side = side;
    return o;
  });
  machine.add(body, drum, ...weight);
  const slab = stage.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 1.6), iron()));

  const pushes = Array.from({ length: PUSHES }, () => {
    const f = stage.force(M.gold, CSS.gold, 3);
    return { ...f, grip: grip(stage.group, 0.4), trace: stage.strand(130, () => 0.62, { width: 2, color: M.blue }), bar: stage.add(fatLine([0, 0, 0, 0, 1, 0], { color: M.blue, width: 5 }), true) };
  });
  return {
    stage, floor, wall, face, axes, fan, machine, weight, slab, pushes,
    names: { t: name('t', '', T1 + 0.45, 0, 0), x: name('x', '', 0, 3.6, 0), z: name('ω', '', 0, 0, Z + 0.5) },
    ticks: { t: Array.from({ length: 9 }, () => tick(2)), x: Array.from({ length: 9 }, () => tick(2)), z: Array.from({ length: 7 }, () => tick(3)) },
    past: stage.strand(520, stage.PAST),
    future: stage.strand(360, stage.FUTURE, { width: 2.2 }),
    gain: stage.add(fatLine(new Array(300 * 3).fill(0), { color: M.white, width: 2.4 }), true),
    low: stage.add(fatLine(new Array(300 * 3).fill(0), { color: M.white, width: 1.2 }), true),
    natural: stage.add(fatLine([T0, 0, 0, T1, 0, 0], { color: M.white, width: 1.4 })),
    naturalTag: stage.tag('ω₀', { rank: 7 }),
    peak: stage.tag('', { rank: 7, answer: true }),
    spring: coil(stage, { coils: 8, radius: 0.3 }),
    pull: stage.force(M.gold, CSS.gold, 6),
    grip: grip(machine, 1),
    hint: stage.tag('', { cls: 'hint', rank: 9 }),
    offered: true,
    scale: { t: 0, x: 0 },
    goal: { t: 1, x: 1 },
    wMax: 1,
    key: '',
  };
}

const zOf = (h, w) => (w / h.wMax) * 2 * Z - Z;
/** The first push is nearest, so the row runs across the view. */
const lane = (i) => Z - 1 - (i / (PUSHES - 1)) * (2 * Z - 1);
/** Put ticks at round values between lo and hi. Zero needs none. */
function lay(stage, list, step, lo, hi, unitName, times) {
  let v = Math.ceil(lo / step - 1e-6) * step;
  for (const o of list) {
    if (Math.abs(v) < step / 2) v += step;
    o.used = v <= hi;
    o.value = v;
    stage.say(o, `${signed(Number((v * times).toPrecision(3)))} ${unitName}`);
    v += step;
  }
}
const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);
const from = new THREE.Vector3();
const side = new THREE.Vector3();
const flat = new Float32Array(900);

/** Set the axes for a new situation: the whole resonance curve, or the whole motion, fits. */
function setAxes(s, h) {
  const w = w0(s);
  if (isPushes(s)) {
    h.table = table(s);
    const t0 = s.t0 || 0;
    let size = 0;
    for (let i = 0; i <= 200; i++) size = Math.max(size, Math.abs(h.table(t0 + (i / 200) * (ends(s) - t0)).x));
    h.goal = { t: (ends(s) - t0) / (T1 - T0), x: (size || 1) / 3.2 };
    h.top = Math.max(...moments(s).map((q) => Math.abs(force(s, q))));
  } else {
    const still = Math.abs(s.F) / s.k;
    const most = Math.min(8 * still, s.c ? s.F / (s.c * w) : Infinity);
    h.goal = { t: niceStep((2 * Math.PI) / w / 4), x: (Math.max(still, most) || 1) / 3.2 };
    h.wMax = Math.max(2.4 * w, 1.2 * s.w);
  }
  h.scale = { ...h.goal };
  h.key = '';
}
const shape = (s) => [s.m, s.c, s.k, s.F, s.w, s.x0, s.v0, ...(s.samples || [])].join();

export default defineScene({
  id: 'resonance', exam: 'u2', title: 'Machine on a mount', hint: 'Drag the machine to change its speed.', gapLimit: 1e-6, scenarios, model,
  fixed: isPushes,
  scene: {
    views: (s) => (isPushes(s) ? PUSHED : SPEEDS),
    hand: {
      parts: (h) => (h.pushes[0].grip.visible ? h.pushes.map((p, i) => ({ grip: p.grip, axis: 'y', i })) : [{ grip: h.grip, axis: 'z' }]),
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { stopAt: null, touched: true });
      },
      move(s, h, value, part) {
        if (isPushes(s)) {
          s.samples[part.i] = Math.round((THREE.MathUtils.clamp(value, -3, 3) / 2.4) * h.top);
          return;
        }
        if (s.run.playing) rebase(s, model);
        s.w = Number((((THREE.MathUtils.clamp(value, -Z, Z) + Z) / (2 * Z)) * h.wMax).toPrecision(3));
      },
    },
  },
  sliders: [
    ['w', 'Drive speed ω (rad/s)', (s) => (s.mode === 'exponential' ? [-3, 1, 0.05] : [0, Number((2.4 * w0(s)).toPrecision(3)), Number((0.02 * w0(s)).toPrecision(2))])],
    ['c', 'Damping c (N s/m)', (s) => [Math.min(0, s.c), Number((2.4 * Math.sqrt(s.k * s.m)).toPrecision(2)), niceStep(Math.sqrt(s.k * s.m) / 100)], CSS.green],
    ['F', 'Strength of the push F (N)', (s) => [0, niceStep((s.mode === 'sinusoid' ? 0.005 : 5) * (s.mode === 'sinusoid' ? s.k : 1)), niceStep((s.mode === 'sinusoid' ? 5e-5 : 0.05) * (s.mode === 'sinusoid' ? s.k : 1))], CSS.gold],
  ],
  hidden: (s, key) => (key === 'w' ? !['sinusoid', 'exponential'].includes(s.mode) : key === 'F' ? !['sinusoid', 'exponential', 'polynomial'].includes(s.mode) : false),
  note: 'The push has the same strength at every speed. Drag the empty space to turn the view.',
  pace(s) {
    pace(s, w0(s), 2.4);
    if (isPushes(s)) s.run.speed = (ends(s) - (s.t0 || 0)) / 9;
  },
  tick(dt, s) {
    const moved = advance(s, dt, isPushes(s) ? {} : model);
    if (isPushes(s) && s.t > ends(s)) s.t = s.t0 || 0;
    return moved;
  },
  compute(s) {
    const r = response(s, s.t);
    return { ...r, zeta: s.c / (2 * Math.sqrt(s.k * s.m)), y: r.x, force: drive(s, s.t), ...(isPushes(s) ? { pushes: parts(s, s.t).reduce((a, b) => a + b, 0) } : {}) };
  },
  verify(s, c) {
    const t0 = s.t0 || 0;
    return checkMotion({ m: s.m, c: s.c, k: s.k, F: (t) => drive(s, t + t0), x0: s.x0, v0: s.v0, t: s.t - t0 }, c, 6000);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage } = h;
    const { camera, controls, t, dt = 0.016 } = ctx;
    const pushed = isPushes(s);
    if (s.run.fresh) {
      setAxes(s, h);
      h.offered = !pushed || s.mode === 'record';
      s.run.fresh = false;
    }
    h.scale.x *= (h.goal.x / h.scale.x) ** Math.min(1, dt * 5);
    const { scale } = h;
    const u = length(h.goal.x);

    const looking = side.copy(camera.position).sub(controls.target).normalize().toArray().map(Math.abs);
    const alongT = looking[0] > 0.97;
    const alongZ = looking[2] > 0.985;
    const right = side.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize().clone();
    h.floor(smooth(looking[1], 0.02, 0.2));
    h.wall(smooth(looking[2], 0.93, 0.998));
    h.face(smooth(looking[0], 0.93, 0.998));
    h.axes[0].visible = !alongT;
    h.axes[2].visible = !alongZ;

    // Where now is: the middle of the scene for a drive, moving along it for a list of pushes.
    const t0 = s.t0 || 0;
    const X = pushed ? T0 + (t - t0) / scale.t : 0;
    const z = pushed ? Z + 0.6 : zOf(h, s.w);
    const now = pushed ? h.table(t) : at(s, model, t);
    const y = now.x / scale.x;
    if (Math.abs(now.x) > 4 * h.goal.x && !ctx.blind) h.goal.x *= 1.6;

    const key = `${shape(s)}|${h.goal.x}|${h.goal.t}|${s.mode}`;
    if (key !== h.key) {
      h.key = key;
      if (pushed) h.table = table(s);
      const span = pushed ? ends(s) - t0 : (T1 - T0) * h.goal.t;
      lay(stage, h.ticks.t, niceStep(span / 7), pushed ? t0 : T0 * h.goal.t, pushed ? ends(s) : T1 * h.goal.t, 's', 1);
      lay(stage, h.ticks.x, niceStep(h.goal.x * 0.9), -3.4 * h.goal.x, 3.4 * h.goal.x, u.unit, u.times);
      lay(stage, h.ticks.z, niceStep(h.wMax / 6), 0, pushed ? -1 : h.wMax * 1.001, 'rad/s', 1);
      stage.say(h.names.z, pushed ? 'the first push is on the right' : 'ω');
      h.names.z.element.classList.toggle('name', !pushed);
    }

    // The motion: bright behind, faint ahead.
    const line = (X1, r) => r && [X1, r.x / scale.x, z];
    if (pushed) {
      h.past.draw((i, f) => line(X - f * (X - T0), h.table(t - f * (t - t0))));
      h.future.draw((i, f) => line(X + f * (T1 - X), h.table(t + f * (ends(s) - t))));
    } else {
      h.past.draw((i, f) => line(f * T0, at(s, model, t + f * T0 * scale.t)));
      let out = false; // a motion that grows for ever is drawn as far as the picture goes
      h.future.draw((i, f) => {
        const r = model.exact(s, t + f * T1 * scale.t);
        out ||= Math.abs(r.x) > 4.3 * scale.x;
        return out ? null : line(f * T1, r);
      });
    }

    // Every speed at once: the settled motions side by side, with the push at the same point of its turn.
    const theta = s.w * t + s.phi;
    for (const o of [...h.fan.map((f) => f.line), h.gain, h.low, h.natural]) o.visible = !pushed;
    if (!pushed) {
      const settled = (w) => {
        const d = s.k - s.m * w * w;
        const D = Math.hypot(d, s.c * w);
        return { A: D > 1e-9 * s.k ? s.F / D / scale.x : 1e6, lag: Math.atan2(s.c * w, d) };
      };
      h.fan.forEach((f, i) => {
        const w = ((i + 0.5) / h.fan.length) * h.wMax;
        const { A, lag } = settled(w);
        f.line.visible = A < 5;
        if (A < 5) f.draw((j, q) => [-2.6 * q, A * Math.cos(theta - w * 2.6 * q * scale.t - lag), zOf(h, w)]);
      });
      for (const [o, sign] of [[h.gain, 1], [h.low, -1]]) {
        for (let i = 0; i < 300; i++) flat.set([0, sign * Math.min(4.4, settled((i / 299) * h.wMax).A), -Z + (i / 299) * 2 * Z], i * 3);
        updateFatLine(o, flat);
      }
      const zn = zOf(h, w0(s));
      updateFatLine(h.natural, [T0, 0, zn, T1, 0, zn]);
      h.naturalTag.position.set(alongT ? 0 : T1 - 0.6, alongT ? -0.75 : 0.25, zn);
      const mine = settled(s.w);
      stage.say(h.peak, mine.A < 1e5 ? `steady ${steady(mine.A * scale.x * u.times, h.goal.x * u.times)} ${u.unit}` : 'grows for ever');
      h.peak.position.set(0, Math.min(4.3, mine.A) + 0.35, z);
    }
    stage.show(h.naturalTag, !pushed && !alongZ);
    stage.show(h.peak, !pushed && (alongT || h.peak.position.y > y + 1.1));

    // The machine and its push.
    h.machine.position.set(X, y, z);
    h.slab.position.set(X, SLAB - 0.07, z);
    h.spring(X, SLAB, y - 0.4, z);
    for (const o of h.weight) {
      o.visible = !pushed;
      o.position.set(o.userData.side * 0.45, 0.2 * Math.cos(theta), 0.2 * Math.sin(theta));
    }
    const F = drive(s, t);
    const top = pushed ? h.top : Math.abs(s.F);
    from.set(X, y + (F > 0 ? 0.4 : -0.4), z);
    side.copy(right).multiplyScalar(0.95);
    h.pull.set(from, F > 0 ? UP : DOWN, (2 * Math.abs(F)) / (top || 1), `${steady(F, top / 2)} N`, side);
    if (ctx.blind) h.pull.hide();

    // Any force: each push on its own line, and what it has left by now.
    const list = pushed ? moments(s) : [];
    h.pushes.forEach((p, i) => {
      p.trace.line.visible = false;
      p.bar.visible = false;
      p.grip.visible = s.mode === 'record';
      if (!pushed) return p.hide();
      const q = list[i];
      const f = force(s, q);
      const zi = lane(i);
      const Xi = T0 + (q - t0) / scale.t;
      const h1 = (2.4 * f) / h.top;
      p.set(from.set(Xi, 0, zi), f > 0 ? UP : DOWN, Math.abs(h1), '', null);
      p.arrow.setColor?.(q <= t ? M.gold : 0x6b5230);
      p.grip.position.set(Xi, h1, zi);
      if (q >= t) return;
      const imp = (f * lasts(s)) / PUSHES;
      const { x: left } = response1(s, t - q);
      p.trace.line.visible = !alongT;
      p.trace.draw((j, r) => [Xi + r * (X - Xi), (imp * response1(s, r * (t - q)).x) / scale.x, zi]);
      p.bar.visible = Math.abs(imp * left) > 0.03 * scale.x;
      if (p.bar.visible) updateFatLine(p.bar, [X, 0, zi, X, (imp * left) / scale.x, zi]);
    });

    for (const o of h.ticks.t) {
      o.position.set(pushed ? T0 + (o.value - t0) / scale.t : o.value / scale.t, -0.3, 0);
      stage.show(o, o.used && !alongT);
    }
    for (const o of h.ticks.x) {
      o.position.set(0, o.value / scale.x, 0).addScaledVector(right, alongT ? -4.5 : -0.8);
      stage.show(o, o.used);
    }
    for (const o of h.ticks.z) {
      o.position.set(0, -0.3, zOf(h, o.value));
      stage.show(o, o.used && !alongZ);
    }
    stage.show(h.names.t, !alongT);
    stage.show(h.names.z, pushed ? alongT : !alongZ);
    h.names.z.position.set(0, pushed ? -3.7 : 0, pushed ? 0 : Z + 0.6);
    h.names.x.position.set(0, 3.7, 0).addScaledVector(right, alongT ? -4.5 : -0.8);
    stage.say(h.hint, pushed ? 'Drag a push' : 'Drag to change speed');
    if (pushed) h.hint.position.set(T0 + (list[6] - t0) / scale.t, 1.9, lane(6));
    else h.hint.position.set(0, y - 0.95, z);
    stage.show(h.hint, h.offered && !ctx.blind && !alongZ && (!alongT || !pushed));
    return [{ object: h.machine, r: 0.6 }];
  },
  law: (s) => {
    const left = String.raw`m x''+\textcolor{#83c167}{c x'}+k x=`;
    if (isPushes(s)) return [`${left}\\textcolor{#f0ac5f}{f(t)}`, String.raw`x=x_{\text{free}}+\int_{${s.t0 || 0}}^{t} h(t-\tau)\,\textcolor{#f0ac5f}{f(\tau)}\,d\tau`];
    return [`${left}\\textcolor{#f0ac5f}{F\\cos\\omega t}`, String.raw`A=\dfrac{F}{\sqrt{(k-m\omega^2)^2+(c\omega)^2}}`];
  },
  liveRows: (s, c) => {
    const step = isPushes(s) ? Math.max(Math.abs(c.x), 1e-9) : c.resonant ? s.F / s.k : c.amplitude;
    const u = length(step / 2);
    const x = (v) => `${steady(v * u.times, (step * u.times) / 2)} ${u.unit}`;
    const n = (v) => `${steady(v, Math.max(Math.abs(s.F), Math.abs(c.force), 1e-9) / 2)} N`;
    if (isPushes(s)) return term('force now', n(c.force), CSS.gold) + term('left by the start', x(c.free)) + term(`+ left by ${PUSHES} pushes`, x(c.pushes), CSS.blue) + total('motion x', x(c.x)) + term('damping ratio ζ', fig(c.zeta));
    return term('m x″', n(c.force - s.c * c.v - s.k * c.x)) + term('+ c x′', n(s.c * c.v), CSS.green) + term('+ k x', n(s.k * c.x)) + total('sum = push', n(c.force)) + term('steady size A', c.resonant ? 'grows for ever' : x(c.amplitude)) + term('lag behind the push', c.resonant ? '90°' : `${fig((c.phase * 180) / Math.PI)}°`) + term('ω₀', `${fig(c.wn)} rad/s`) + term('damping ratio ζ', fig(c.zeta));
  },
  coach(s, c) {
    if (s.mode === 'record') return { title: 'A force is a row of pushes', body: 'Each short push leaves its own free motion behind. Add up what they have left by now and you have x. More, shorter pushes make the sum exact.' };
    if (isPushes(s)) return { title: 'The same sum for a formula', body: 'A formula for the force changes nothing. Each instant leaves a free motion, and the integral adds them.' };
    if (s.c === 0) return { title: c.resonant ? 'Each push adds to the last' : 'No damping: two beats at once', body: c.resonant ? 'The drive keeps step with the machine’s own motion, so every push adds energy and nothing takes it away. The size grows in a straight line.' : 'The machine’s own motion never dies away. It runs beside the drive and the two go in and out of step.' };
    if (s.c * s.c >= 2 * s.k * s.m) return { title: 'No peak at all', body: 'With this much damping the machine moves less as it runs faster. A slow drive moves it most.' };
    const r = s.w / c.wn;
    if (r < 0.8) return { title: 'Slow: the mount follows', body: 'The machine moves almost in step with the push. Its size is close to F/k.' };
    if (r > 1.3) return { title: 'Fast: the mass wins', body: 'The machine lags by nearly half a turn and hardly moves. This is why a mount is soft.' };
    return { title: 'Near ω₀: only damping holds it', body: 'The spring and the mass nearly cancel. What is left to resist the push is the damper.' };
  },
});

/** The free motion after a unit push, at time t since it. */
function response1(s, t) {
  return forcedOscillator(s.m, s.c, s.k, 0, 0, 0, 0, 1 / s.m, t);
}
