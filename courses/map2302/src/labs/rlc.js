/** Shows that a series circuit is the spring's equation again: charge is the position, current is
 * the velocity. Closed solution of L q″ + R q′ + q/C = V cos(ωt + φ); verify() steps it by RK4 with
 * its energy account. */
import { forcedOscillator } from '@flux/subjects/math/oscillator.js';
import { defineScene, term, total } from '../scene/lab.js';
import { CSS, M, THREE, createStage, fatLine, grip, updateFatLine } from '../scene/stage.js';
import { PHASE_VIEWS, createPhase, steady } from '../scene/phase.js';
import { hold, letGo, pace } from '../scene/run.js';
import { checkMotion } from '../scene/verify.js';
import { fig } from '../ui/format.js';

const source = (s, t) => s.V * Math.cos(s.w * t + s.phi);
const model = {
  exact: (s, t) => forcedOscillator(s.L, s.R, 1 / s.C, s.V * Math.cos(s.phi), -s.V * Math.sin(s.phi), s.w, s.x0, s.v0, t),
  carry(s, dt) {
    s.phi = (s.phi + s.w * dt) % (2 * Math.PI);
  },
};
const base = { L: 0.1, R: 40, C: 1e-5, V: 0, w: 700, phi: 0, x0: 5e-5, v0: 0, t: 0.004 };
const scenarios = [
  { id: 'ring', short: 'Rings', name: 'A charged capacitor rings down', ...base },
  { id: 'critical', short: 'Critical', name: 'Critical resistance', ...base, R: 200 },
  { id: 'drive', short: 'Driven', name: 'A source drives the loop', ...base, V: 5, x0: 0, t: 0.01 },
  { id: 'ideal', short: 'No R', name: 'No resistance', ...base, R: 0 },
];
const REACH = 3;
const w0 = (s) => 1 / Math.sqrt(s.L * s.C);

const COACH = {
  ring: { title: 'Charge overshoots', body: 'When the capacitor is empty the current is near its largest. The inductor keeps it flowing, so the plates charge up the other way round.' },
  critical: { title: 'No ringing', body: 'At R = 2√(L/C) the two roots meet. The charge leaves without swinging past zero.' },
  over: { title: 'The resistor holds it back', body: 'Both roots are real. The slow one is close to 1/(RC), the time scale of a capacitor and resistor alone.' },
  drive: { title: 'The source sets the beat', body: 'The ringing from the start dies away. What stays has the source’s frequency.' },
  none: { title: 'Energy goes back and forth', body: 'With no resistance nothing is lost. Energy moves between the plates and the coil, and the loop closes on itself.' },
};

/** A small schematic that faces the reader. The charges on the wire have moved by exactly q. */
function circuit(stage) {
  const g = stage.add(new THREE.Group());
  const W = 2.1;
  const H = 0.75;
  const ink = (q, color = 0xd8d2cc, width = 2.2) => {
    const l = fatLine(q.flat(), { color, width });
    g.add(l);
    return l;
  };
  const hump = Array.from({ length: 65 }, (_, i) => [-0.8 + (1.6 * i) / 64, H + 0.24 * Math.abs(Math.sin((i / 64) * 4 * Math.PI)), 0]);
  ink([[W, 0.14, 0], [W, H, 0], [0.8, H, 0]]);
  ink(hump);
  ink([[-0.8, H, 0], [-W, H, 0], [-W, -H, 0], [-0.7, -H, 0]]);
  ink([[-0.7, -H, 0], ...[0, 1, 2, 3, 4, 5].map((i) => [-0.58 + i * 0.232, -H + (i % 2 ? -0.2 : 0.2), 0]), [0.7, -H, 0]], M.green);
  ink([[0.7, -H, 0], [W, -H, 0], [W, -0.14, 0]]);
  ink([[W - 0.42, 0.14, 0], [W + 0.42, 0.14, 0]], M.blue, 4);
  ink([[W - 0.42, -0.14, 0], [W + 0.42, -0.14, 0]], M.blue, 4);
  const ring = ink(Array.from({ length: 49 }, (_, i) => [-W + 0.34 * Math.cos((i * Math.PI) / 24), 0.34 * Math.sin((i * Math.PI) / 24), 0]), M.gold);
  // Where the charges run: once round the loop from one plate to the other.
  const path = [[W, -0.14], [W, -H], [-W, -H], [-W, H], [W, H], [W, 0.14]];
  const legs = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
  const length = legs.reduce((a, b) => a + b, 0);
  const point = (d) => {
    let i = 0;
    while (i < legs.length - 1 && d > legs[i]) d -= legs[i++];
    const f = d / legs[i];
    return [path[i][0] + f * (path[i + 1][0] - path[i][0]), path[i][1] + f * (path[i + 1][1] - path[i][1])];
  };
  const dots = Array.from({ length: 14 }, () => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 8), new THREE.MeshBasicMaterial({ color: M.yellow }));
    g.add(o);
    return o;
  });
  const on = (color, x, y, rank, dx = 0) => {
    const t = stage.tag('', { color, x, y, rank, dx, answer: true });
    g.add(t);
    return t;
  };
  const volts = { L: on('', 0, H + 0.55, 7), R: on(CSS.green, 0, -H - 0.5, 7), C: on(CSS.blue, W + 0.6, 0, 7, 0.5), V: on(CSS.gold, -W - 0.5, 0, 7, -0.5) };
  const signs = [0.36, -0.36].map((y) => on('', W - 0.6, y, 6));
  return {
    volts,
    draw({ q, tell, driven, camera, y }) {
      g.position.set(0, y, 0);
      g.quaternion.copy(camera.quaternion);
      dots.forEach((o, i) => {
        const d = ((i / dots.length + q * 0.12) % 1 + 1) % 1;
        o.position.set(...point(d * length), 0.02);
      });
      ring.visible = driven;
      for (const [k, text] of Object.entries(tell)) stage.say(volts[k], text);
      stage.show(volts.V, driven);
      signs.forEach((o, i) => {
        stage.say(o, (q > 0) === (i === 0) ? '+' : '−');
        stage.show(o, Math.abs(q) > 0.25);
      });
    },
  };
}

function build(ctx) {
  const stage = createStage(ctx);
  const phase = createPhase(stage, { t: { name: 't', unit: 'ms', times: 1e3 }, x: { name: 'q', unit: 'µC', times: 1e6 }, v: { name: 'I', unit: 'mA', times: 1e3 } });
  const ball = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 20), new THREE.MeshStandardMaterial({ color: M.blue, roughness: 0.4 })));
  return {
    stage, phase, ball,
    grip: grip(ball, 0.95),
    stem: stage.add(fatLine([0, 0, 0, 0, 1, 0], { color: M.blue, width: 4 })),
    loop: circuit(stage),
    hint: stage.tag('Drag the charge', { cls: 'hint', rank: 9 }),
    offered: true,
  };
}

export default defineScene({
  id: 'rlc', exam: 'u2', title: 'Series circuit', hint: 'Drag the charge and let go.', gapLimit: 1e-6, scenarios, model,
  scene: {
    views: PHASE_VIEWS,
    hand: {
      parts: (h) => [{ grip: h.grip, axis: 'y' }],
      down(s, h) {
        h.offered = false;
        hold(s, model);
      },
      move(s, h, y) {
        s.run.target = THREE.MathUtils.clamp(y, -REACH, REACH) * h.phase.scale.x;
      },
      up: (s, h) => letGo(s, w0(s), 3.8 * h.phase.scale.x),
    },
  },
  sliders: [
    ['R', 'Resistance R (Ω)', [0, 400, 5], CSS.green],
    ['L', 'Inductance L (mH)', [20, 400, 5]],
    ['C', 'Capacitance C (µF)', [2, 40, 0.5], CSS.blue],
  ],
  get: (s, key) => Number((key === 'L' ? s.L * 1e3 : key === 'C' ? s.C * 1e6 : s.R).toPrecision(6)),
  set(s, key, v) {
    s[key] = key === 'L' ? v / 1e3 : key === 'C' ? v / 1e6 : v;
  },
  switches: [['volts', 'Voltages']],
  note: 'Drag the charge and let go. Drag the empty space to turn the view.',
  pace: (s) => pace(s, w0(s), 2.2),
  compute(s) {
    const r = model.exact(s, s.t);
    const VC = r.x / s.C;
    const src = source(s, s.t);
    return { ...r, q: r.x, I: r.v, VC, VR: s.R * r.v, VL: src - s.R * r.v - VC, source: src };
  },
  verify: (s, c) => checkMotion({ m: s.L, c: s.R, k: 1 / s.C, F: (t) => source(s, t), x0: s.x0, v0: s.v0, t: s.t }, c, 4096),
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    if (s.run.fresh) {
      let size = 0;
      for (let i = 0; i <= 160; i++) size = Math.max(size, Math.abs(model.exact(s, ((i / 160) * 24) / w0(s)).x));
      h.phase.setScale(size || 5e-5, w0(s));
      s.run.fresh = false;
    }
    const p = h.phase.draw(s, model, ctx);
    h.ball.position.set(0, p.y, 0);
    updateFatLine(h.stem, [0, 0, 0, 0, p.y, 0]);
    const V = source(s, ctx.t);
    const VC = p.x / s.C;
    const VR = s.R * p.v;
    const step = Math.max(h.phase.goal.x / s.C, 1e-6);
    const tell = s.run.held ? { L: 'L', R: 'R', C: `q/C ${steady(VC, step)} V`, V: '' } : { L: `L I′ ${steady(V - VR - VC, step)} V`, R: `R I ${steady(VR, step)} V`, C: `q/C ${steady(VC, step)} V`, V: `${steady(V, step)} V` };
    h.loop.draw({ q: p.y, tell: s.show.volts === false ? { L: 'L', R: 'R', C: 'C', V: 'V' } : tell, driven: s.V !== 0, camera: ctx.camera, y: 5 });
    h.hint.position.set(0, p.y - 0.85, 0);
    if (Math.hypot(p.y, p.z) < 0.02 && !s.run.held) h.offered = true;
    h.stage.show(h.hint, h.offered && !p.alongT && !p.alongV && !ctx.blind);
    return [{ object: h.ball, r: 0.32 }];
  },
  law: (s) => [String.raw`L q''+\textcolor{#83c167}{R q'}+\textcolor{#58c4dd}{q/C}=${s.V ? String.raw`\textcolor{#f0ac5f}{V\cos\omega t}` : '0'}`, String.raw`I=q',\quad \omega_0=1/\sqrt{LC}`],
  liveRows: (s, c) => {
    const step = Math.max(Math.abs(s.x0), Math.abs(s.v0) / c.wn, s.C * Math.abs(s.V), 1e-9) / 2;
    const v = (x) => (s.run.held ? '–' : `${steady(x, step / s.C)} V`);
    return term('charge q', `${steady(c.q * 1e6, step * 1e6)} µC`, CSS.blue) + term('current I', s.run.held ? '–' : `${steady(c.I * 1e3, step * c.wn * 1e3)} mA`, CSS.green) + term('L I′', v(c.VL)) + term('+ R I', v(c.VR), CSS.green) + term('+ q/C', v(c.VC), CSS.blue) + total(s.V ? 'sum = source' : 'sum', v(c.source)) + term('stored energy', s.run.held ? '–' : `${steady(c.energy * 1e6, (step * step * 1e6) / s.C)} µJ`) + term('damping ratio ζ', fig(c.zeta));
  },
  coach: (s, c) => (s.V ? COACH.drive : s.R === 0 ? COACH.none : c.regime === 'critical' ? COACH.critical : c.regime === 'overdamped' ? COACH.over : COACH.ring),
});
