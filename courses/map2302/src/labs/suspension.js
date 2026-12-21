/** Shows that a car body is driven by the height of the road and by how fast it changes.
 * Eibach's cited 300 lbf/in spring rate is real; mass, shock damping and road are chosen.
 * Closed pieces, joined at the edges of each bump; verify() steps the equation by RK4. */
import { forcedOscillator } from '@flux/subjects/math/oscillator.js';
import { SPRING } from '../data/devices.js';
import { defineScene, term, total } from '../scene/lab.js';
import { CSS, M, THREE, coil, createStage, fatLine, grip, iron, steel, updateFatLine } from '../scene/stage.js';
import { signed, steady } from '../scene/phase.js';
import { at, niceStep } from '../scene/run.js';
import { checkMotion } from '../scene/verify.js';
import { fig } from '../ui/format.js';

export { SPRING } from '../data/devices.js';

const EVERY = 3.2; // seconds from one bump to the next
const corner = { m: 300, c: 2000, k: SPRING.rate, B: 0.05, duration: 0.4, w: 12, lead: 0, x0: 0, v0: 0, t0: -1, t: 0.8, mode: 'bump' };
const scenarios = [
  { id: 'bump', short: 'Bump', name: 'A smooth 5 cm bump', ...corner },
  { id: 'weak', short: 'Worn shock', name: 'The same bump with a worn shock', ...corner, c: 500 },
  { id: 'washboard', short: 'Washboard', name: 'A washboard road', ...corner, B: 0.02, t0: 0, t: 1, mode: 'periodic' },
];

/** The road under the wheel at time t: its height r and its rate r′. `lead` is where the last change fell. */
export function road(s, t) {
  if (s.mode !== 'bump') return { r: s.B * Math.cos(s.w * (t + s.lead)), v: -s.B * s.w * Math.sin(s.w * (t + s.lead)) };
  const p = t + s.lead;
  const u = p < 0 ? s.duration : p % EVERY;
  if (u >= s.duration) return { r: 0, v: 0 };
  return { r: s.B * Math.sin((Math.PI * u) / s.duration) ** 2, v: ((s.B * Math.PI) / s.duration) * Math.sin((2 * Math.PI * u) / s.duration) };
}

/** A bump is a constant and one cosine, so each stretch of road has a closed solution. */
function stretch(s, p, on, x, v, t) {
  if (!on) return forcedOscillator(s.m, s.c, s.k, 0, 0, 0, x, v, t);
  const w = (2 * Math.PI) / s.duration;
  const C = (-s.k * s.B) / 2;
  const S = (s.c * s.B * w) / 2;
  const a = forcedOscillator(s.m, s.c, s.k, (s.k * s.B) / 2, 0, 0, x, v, t);
  const b = forcedOscillator(s.m, s.c, s.k, C * Math.cos(w * p) + S * Math.sin(w * p), S * Math.cos(w * p) - C * Math.sin(w * p), w, 0, 0, t);
  return { ...a, x: a.x + b.x, v: a.v + b.v };
}
let chain = { key: '', list: [] };
function pieces(s, until) {
  const key = [s.m, s.c, s.k, s.B, s.duration, s.lead, s.x0, s.v0].join();
  if (chain.key !== key) chain = { key, list: [{ t: 0, p: s.lead, x: s.x0, v: s.v0 }] };
  const { list } = chain;
  for (let a = list.at(-1); ; a = list.at(-1)) {
    a.on = a.p < s.duration - 1e-12;
    a.lasts = (a.on ? s.duration : EVERY) - a.p;
    if (a.t + a.lasts > until) return list;
    const end = stretch(s, a.p, a.on, a.x, a.v, a.lasts);
    list.push({ t: a.t + a.lasts, p: a.on ? s.duration : 0, x: end.x, v: end.v });
  }
}
const model = {
  exact(s, t) {
    if (s.mode !== 'bump') {
      const a = s.w * s.lead;
      const [C, S] = [s.k * s.B, -s.c * s.B * s.w];
      return forcedOscillator(s.m, s.c, s.k, C * Math.cos(a) + S * Math.sin(a), S * Math.cos(a) - C * Math.sin(a), s.w, s.x0, s.v0, t);
    }
    const list = pieces(s, t);
    let i = list.length - 1;
    while (list[i].t > t) i--;
    const a = list[i];
    return stretch(s, a.p, a.on, a.x, a.v, t - a.t);
  },
  carry(s, dt) {
    s.lead = (s.lead + dt) % (s.mode === 'bump' ? EVERY : (2 * Math.PI) / s.w);
  },
};

const W = 7.6;
const BODY = 1.5;
const ROAD = -3.1;
const HUB = ROAD + 0.6;
const PER = 0.25; // seconds per scene unit
const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);
const from = new THREE.Vector3();
const side = new THREE.Vector3();

function build(ctx) {
  const stage = createStage(ctx);
  stage.plane([-W, W], [-4, 3.5], (a, b) => [a, b, -0.6])(0.75);
  stage.add(fatLine([-W, BODY, -0.5, W, BODY, -0.5], { color: M.white, width: 1.2, opacity: 0.35 }));
  const body = stage.add(new THREE.Group());
  const block = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.9, 0.5), steel());
  block.position.z = -0.1;
  body.add(block);
  const wheel = stage.add(new THREE.Group());
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.12, 16, 48), iron()), new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 12, 24), steel()));
  const green = new THREE.MeshStandardMaterial({ color: M.green, roughness: 0.5 });
  const tube = stage.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1, 24), green));
  const rod = stage.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 16), steel()));
  const axle = stage.add(fatLine([0, 0, 0, 0, 1, 0], { color: 0xc9c3bd, width: 3 }));
  const handle = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), new THREE.MeshBasicMaterial({ color: M.white })));
  return {
    stage, body, wheel, tube, rod, axle, handle,
    grip: grip(handle, 0.85),
    ground: stage.add(fatLine(new Array(420 * 3).fill(0), { color: M.white, width: 3 })),
    spring: coil(stage, { coils: 6, radius: 0.24, n: 260 }),
    past: stage.strand(420, stage.PAST),
    future: stage.strand(420, stage.FUTURE, { width: 2.4 }),
    k: stage.force(M.blue, CSS.blue),
    c: stage.force(M.green, CSS.green),
    ticks: [-1, 1].map(() => stage.tag('', { cls: 'tick', rank: 3 })),
    roadTick: stage.tag('', { rank: 5 }),
    bodyTag: stage.tag('body', { cls: 'part', rank: 4, x: W - 0.7, y: BODY + 0.25 }),
    roadTag: stage.tag('road', { cls: 'part', rank: 4, x: W - 0.7, y: ROAD - 0.35 }),
    times: [-1.5, -1, -0.5, 0.5, 1, 1.5].map((v) => stage.tag(`${signed(v)} s`, { cls: 'tick', rank: 2, x: v / PER, y: -4.25 })),
    hint: stage.tag('Drag the bump', { cls: 'hint', rank: 9 }),
    offered: true,
    scale: 0,
    goal: 1,
  };
}
const flat = new Float32Array(420 * 3);

export default defineScene({
  id: 'suspension', exam: 'u2', title: 'Car suspension', app: true, hint: 'Drag the bump up or down.', gapLimit: 1e-6, scenarios, model,
  scene: {
    views: { side: { label: 'Side', flat: true, dir: [0, 0, 1], at: [0, -0.4, 0], w: W + 0.3, h: 4.4 } },
    hand: {
      parts: (h) => [{ grip: h.grip, axis: 'y' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { stopAt: null, touched: true });
      },
      move(s, h, y) {
        s.B = Math.round((THREE.MathUtils.clamp((y - ROAD) * h.scale, 0.005, 0.12)) * 1e3) / 1e3;
      },
    },
  },
  sliders: [
    ['c', 'Shock damping c (N s/m)', [300, 6000, 100], CSS.green],
    ['B', 'Height of the road B (m)', [0.005, 0.12, 0.005]],
    ['w', 'How often the ridges come ω (rad/s)', [2, 40, 0.5]],
  ],
  hidden: (s, key) => key === 'w' && s.mode === 'bump',
  switches: [['forces', 'Forces']],
  note: `Spring: Eibach 0600.250.0300, 300 lbf/in. <a href="${SPRING.url}" target="_blank" rel="noreferrer">Maker’s data</a>. The mass, the shock and the road are chosen.`,
  pace(s) {
    s.run.speed = 0.5;
    s.run.span = 2.5;
  },
  compute(s) {
    const r = { ...model.exact(s, Math.max(0, s.t)), ...(s.t < 0 ? { x: 0, v: 0 } : {}) };
    const p = road(s, s.t);
    return { ...r, road: p.r, roadV: p.v, relative: r.x - p.r, zeta: s.c / (2 * Math.sqrt(s.m * s.k)) };
  },
  verify(s, c) {
    return checkMotion({ m: s.m, c: s.c, k: s.k, F: (t) => s.k * road(s, t).r + s.c * road(s, t).v, x0: s.x0, v0: s.v0, t: s.t }, c, 8000);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { t, dt = 0.016 } = ctx;
    if (s.run.fresh) {
      let size = s.B;
      for (let i = 0; i <= 120; i++) size = Math.max(size, Math.abs(model.exact(s, i / 40).x));
      h.goal = size / 1.45;
      if (!h.scale) h.scale = h.goal;
      h.offered = s.mode === 'bump';
      s.run.fresh = false;
    }
    if (s.B / h.goal > 2 && !s.run.held) h.goal = s.B / 1.45;
    h.scale *= (h.goal / h.scale) ** Math.min(1, dt * 5);
    const now = at(s, model, t);
    const y = BODY + now.x / h.scale;
    const p = road(s, t);
    const hub = HUB + p.r / h.scale;
    h.body.position.y = y;
    h.wheel.position.y = hub;
    h.wheel.rotation.z = -t * 6;
    const bottom = y - 0.45;
    updateFatLine(h.axle, [-0.6, hub, 0.1, 0.6, hub, 0.1]);
    h.spring(-0.6, hub, bottom, 0.1);
    h.tube.position.set(0.6, bottom - 0.6, 0.1);
    h.tube.scale.y = 1.2;
    h.rod.position.set(0.6, (hub + bottom - 0.6) / 2, 0.1);
    h.rod.scale.y = Math.max(0.05, bottom - 0.6 - hub);
    for (let i = 0; i < 420; i++) {
      const X = -W + (i / 419) * 2 * W;
      flat.set([X, ROAD + road(s, t + X * PER).r / h.scale, 0], i * 3);
    }
    updateFatLine(h.ground, flat);
    const line = (X) => {
      const r = at(s, model, t + X * PER);
      return r && [X, BODY + r.x / h.scale, 0.3];
    };
    h.past.draw((i, f) => line(-f * W));
    h.future.draw((i, f) => (t + f * W * PER < 0 ? [f * W, BODY, 0.3] : line(f * W)));

    // The crest nearest the middle of the view carries the handle.
    const lead = t + s.lead;
    let X = s.mode === 'bump' ? (s.duration / 2 - lead) / PER : 0;
    if (s.mode === 'bump') while (X < -4) X += EVERY / PER;
    const on = s.mode === 'bump' && X < W;
    h.handle.position.set(X, ROAD + s.B / h.scale, 0.2);
    h.handle.visible = on;
    h.grip.visible = on;
    h.stage.say(h.roadTick, `${fig(s.B * 100)} cm`);
    h.roadTick.position.set(X, ROAD + s.B / h.scale + 0.4, 0);
    h.stage.show(h.roadTick, on && Math.abs(X) > 1.6);
    h.hint.position.set(X, ROAD - 0.6, 0);
    h.stage.show(h.hint, on && h.offered && !ctx.blind);
    const step = niceStep(h.goal * 0.8);
    h.ticks.forEach((o, i) => {
      const v = (i ? 1 : -1) * step;
      h.stage.say(o, `${signed(v * 100)} cm`);
      o.position.set(-W + 0.5, BODY + v / h.scale, 0);
    });

    const K = s.k * (p.r - now.x);
    const C = s.c * (p.v - now.v);
    const newton = 1.6 / (s.k * h.goal * 1.2);
    // On a phone the colour says which force it is. The word would not fit beside the body.
    const push = (f, F, dx, name) => {
      if (s.show.forces === false) return f.hide();
      from.set(dx, y + (F > 0 ? 0.5 : -0.5), 0.5);
      side.set(Math.sign(dx) * 1.35, 0, 0);
      f.set(from, F > 0 ? UP : DOWN, Math.min(2.2, Math.abs(F) * newton), `${innerWidth < 600 ? '' : `${name} `}${steady(Math.abs(F) / 1e3, (s.k * h.goal) / 3e3)} kN`, side);
    };
    push(h.k, K, -0.6, 'spring');
    push(h.c, C, 0.6, 'shock');
    return [{ object: h.body, r: 0.6 }];
  },
  law: () => [String.raw`m x''+\textcolor{#83c167}{c(x'-r')}+\textcolor{#58c4dd}{k(x-r)}=0`, String.raw`r=\text{road},\quad x=\text{body}`],
  liveRows: (s, c) => {
    const size = Math.max(s.B, 1e-4) / 2;
    const cm = (v) => `${steady(v * 100, size * 100)} cm`;
    const n = (v) => `${steady(v / 1e3, (s.k * size) / 1e3)} kN`;
    return term('road r', cm(c.road)) + term('body x', cm(c.x)) + term('m x″', n(s.k * (c.road - c.x) + s.c * (c.roadV - c.v))) + term('+ c(x′ − r′)', n(s.c * (c.v - c.roadV)), CSS.green) + term('+ k(x − r)', n(s.k * (c.x - c.road)), CSS.blue) + total('sum', n(0)) + (s.mode === 'periodic' ? term('body swing ÷ road', fig(c.amplitude / s.B)) : '') + term('damping ratio ζ', fig(c.zeta)) + term('body mass m', `${fig(s.m)} kg`) + term('spring rate k', `${fig(s.k / 1e3)} kN/m`);
  },
  coach(s, c) {
    if (s.mode === 'periodic') {
      const r = s.w / c.wn;
      return r > Math.SQRT2 ? { title: 'Fast ridges are smoothed out', body: 'Above √2 times ω₀ the body moves less than the road. Here a stiffer shock makes the ride rougher, not smoother.' } : { title: 'The body moves more than the road', body: 'Below √2 times ω₀ the body swings further than the ridges are high. Drive faster and the ride gets smoother.' };
    }
    return c.zeta < 0.15 ? { title: 'The bump is over, the body is not', body: 'With little damping the body goes on rocking long after the wheel is back on the flat.' } : { title: 'The shock feels speed, the spring feels height', body: 'The body starts to rise before the crest, because the shock pushes as soon as the road climbs. This model has one mass: no tyre, no bump stops and no roll.' };
  },
});
