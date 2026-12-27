/**
 * End quench: a steel bar at 850 °C with water sprayed on one end. The bar cools under its own hardness curve, on
 * the same distance axis. The learner walks a marker along it and sees the structure there.
 *
 * Shows that a quench does not harden a part equally: the cooling rate at 700 °C falls as 1/x², from 1700 K/s at
 * 1.5 mm to 39 K/s at 10 mm. Plain 1045 turns to martensite only near the end; 4340, whose alloying slows the
 * change to pearlite, hardens all the way along. The erf solution is checked by a Crank–Nicolson solution of the
 * bar, and the drawn section is counted (packages/subjects/src/matsci/jominy.js).
 */
import { BAR, STEELS, hardness, jominyClosed, jominyNumeric, rateAt } from '@flux/subjects/matsci/jominy.js';
import { createSteelSection } from '@flux/subjects/matsci/steel.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { STEEL_CSS, createFace, ink, row, steelInk } from '../scene/section.js';
import { fig } from '../ui/format.js';
import { clock } from './steel.js';

const { abs, log10, max, min, round, sqrt } = Math;
const pct = (x) => `${fig(round(1000 * x) / 10)}%`;
const LONG = 50; // mm drawn
const LO = -1;
/** The clock runs until the marked point is down to 80 °C. */
const lastTime = (xmm) => { const c = jominyClosed({ steel: 's1045', xmm }); let [a, b] = [c.t, 1e6]; for (let i = 0; i < 60; i++) { const m = sqrt(a * b); if (c.T(m) > 80) a = m; else b = m; } return b; };
const timeAt = (s) => 10 ** (LO + s.u * (log10(lastTime(s.xmm)) - LO));

const scenarios = [
  { id: 'end', short: '1045, 5 mm', name: '1045 steel, 5 mm from the end', steel: 's1045', xmm: 5, u: 1, given: '' },
  { id: 'deep', short: '1045, 15 mm', name: '1045 steel, 15 mm in', steel: 's1045', xmm: 15, u: 1, given: '' },
  { id: 'alloy', short: '4340, 15 mm', name: '4340 steel, 15 mm in', steel: 's4340', xmm: 15, u: 1, given: '' },
  { id: 'middle', short: '4140, 25 mm', name: '4140 steel, 25 mm in', steel: 's4140', xmm: 25, u: 1, given: '' },
];
const IDS = Object.keys(STEELS);
const CUT = { x: [-2.95, 3.2], y: [-3.35, -1.62], nx: 360, ny: 101 };
const ROD = { y: [-0.72, -0.12], nx: 240 };
const small = createSteelSection(120, 34);
/** What has formed at the point so far. The shares at the end are the model's. When each part grows is chosen: pearlite from 700 to 550 °C, martensite below 300 °C. */
function structure(c) {
  const slow = min(1, max(0, (BAR.Tn - c.T) / 150));
  const cold = min(1, max(0, (300 - c.T) / 220));
  const [pearlite, martensite] = [(1 - c.f) * slow, c.f * cold];
  return { pearlite, bainite: 0, martensite, austenite: 1 - pearlite - martensite, Tp: 620 };
}
/** Red heat to cold steel. */
const HOT = [[20, ink(0x5b6670)], [400, ink(0x74605c)], [600, ink(0xa53a28)], [750, ink(0xe8622e)], [850, ink(0xffa04d)]];
function glow(T) {
  const i = max(1, HOT.findIndex(([t]) => t >= T));
  const [[a, p], [b, q]] = [HOT[i - 1], HOT[i]];
  const f = min(1, max(0, (T - a) / (b - a)));
  return p.map((v, k) => v + f * (q[k] - v));
}

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'from the sprayed end', unit: 'mm', at: [-2.75, 3.2], n: 5 }, y: { name: 'hardness', unit: 'HRC', at: [1.0, 3.12], n: 4 } });
  map.fit({ x: [0, LONG], y: [10, 65] }, true);
  // The bar is one strip of pixels, coloured by its temperature.
  const pixels = new Uint8Array(ROD.nx * 4).fill(255);
  const heat = new THREE.DataTexture(pixels, ROD.nx, 1);
  heat.magFilter = heat.minFilter = THREE.LinearFilter;
  heat.colorSpace = THREE.SRGBColorSpace;
  const [a, b] = map.at.x;
  const rod = stage.add(new THREE.Mesh(new THREE.PlaneGeometry(b - a, ROD.y[1] - ROD.y[0]), new THREE.MeshBasicMaterial({ map: heat })));
  rod.position.set((a + b) / 2, (ROD.y[0] + ROD.y[1]) / 2, 0);
  const mark = stage.bead(0.13, M.yellow, false);
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  return {
    stage, map, pixels, heat, mark, hold: grip(mark, 0.5), section: createSteelSection(CUT.nx, CUT.ny), metal: createFace(stage, CUT),
    curves: IDS.map(() => createLines(stage, { width: 2, opacity: 1, most: 130, answer: true })),
    names: IDS.map((id) => tag(STEELS[id].name.split(' ')[0], { rank: 5, answer: true })),
    dot: stage.bead(0.11, M.yellow), drop: createLines(stage, { color: M.yellow, width: 1.6, opacity: 0.6, most: 6 }),
    water: Array.from({ length: 12 }, () => stage.bead(0.035, M.blue, false)),
    shares: row(stage, [0, 1, 2].map(() => tag('', { rank: 8, answer: true })), CUT.y[1] + 0.26, [-2.95, 3.2]),
    hard: tag('', { cls: 'part live', rank: 9, answer: true, color: CSS.yellow }), now: tag('', { rank: 7, given: true, color: CSS.yellow }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    offered: true,
  };
}

export default defineScene({
  id: 'jominy', exam: 'u3', title: 'End quench', hint: 'Drag the yellow dot along the 1045 bar. Then pick another steel above and walk along that one.', gapLimit: 1e-2, scenarios,
  scene: {
    views: { bar: { label: 'Bar', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 3.62, h: 3.72 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
        s.u = 1;
      },
      move(s, h, x) { s.xmm = round(2 * min(LONG, max(1.5, h.map.inv('x', x)))) / 2; },
    },
  },
  sliders: [
    ['xmm', 'Distance from the sprayed end (mm)', [1.5, LONG, 0.5], CSS.yellow],
  ],
  set(s, key, v) {
    s[key] = v;
    s.u = 1;
    s.run.playing = false;
  },
  note: 'Hardness and the rate each steel needs are model values, not measurements. The section is a drawing. Its areas are the computed shares once cold.',
  ...mover('u', { from: 0, to: 1, watch: 10 }),
  sweep: () => ({ key: 'xmm', lo: 1.5, hi: LONG }),
  compute(s) {
    const c = jominyClosed(s);
    const now = timeAt(s);
    const T = c.T(now);
    return { x: c.x, t: c.t, rate: c.rate, f: c.f, H: c.H, now, T, ...structure({ T, f: c.f }) };
  },
  verify(s, c) {
    const two = jominyNumeric(s);
    let hard = 0;
    for (const p of small.draw(c)) hard += p === 3;
    return max(4 * abs(two.t - c.t) / c.t, 4 * abs(two.rate - c.rate) / c.rate, abs(hard / (120 * 34) - c.martensite));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, map } = h;
    map.face(ctx);
    const X = map.X(s.xmm);
    for (let i = 0; i < ROD.nx; i++) {
      const T = jominyClosed({ steel: s.steel, xmm: ((i + 0.5) / ROD.nx) * LONG }).T(c.now);
      h.pixels.set(glow(T).map(round), 4 * i);
    }
    h.heat.needsUpdate = true;
    const mid = (ROD.y[0] + ROD.y[1]) / 2;
    h.mark.position.set(X, mid, 0.3);
    h.hold.visible = !ctx.blind;
    // Water hits the end while the clock runs.
    h.water.forEach((o, i) => {
      const f = (((c.now > 0 ? s.u * 40 : 0) + i / 12) % 1);
      o.position.set(-3.45 + 0.65 * f, ROD.y[0] + ((i * 5) % 12) / 12 * (ROD.y[1] - ROD.y[0]) + 0.03, 0.2);
    });
    IDS.forEach((id, i) => {
      const mine = id === s.steel;
      h.curves[i].draw(Array.from({ length: 98 }, (_, k) => { const x = 1.5 + k * 0.5; return [map.X(x), map.Y(hardness(id, rateAt(x / 1000).rate).H), mine ? 0.12 : 0.06]; }));
      h.curves[i].o.material.color.set(mine ? M.white : M.grey);
      h.curves[i].o.material.linewidth = mine ? 4 : 1.8;
      const xn = [40, 26, 40][i];
      const Hn = hardness(id, rateAt(xn / 1000).rate).H;
      h.names[i].position.set(map.X(xn), map.Y(Hn) + [-0.2, 0.3, 0.24][i], 0.3);
      h.names[i].element.style.color = mine ? 'var(--text)' : 'var(--text-muted)';
      stage.show(h.names[i], true);
    });
    const Y = map.Y(c.H);
    h.dot.position.set(X, Y, 0.3);
    h.drop.draw([[X, map.at.y[0], 0.05], [X, ROD.y[1], 0.05]]);
    if (!ctx.blind) {
      h.section.draw(c);
      h.metal.paint([c.pearlite, c.martensite].map((v) => v.toFixed(4)).join(), steelInk(h.section));
    }
    h.shares(['austenite', 'pearlite', 'martensite'].map((k) => ({ text: `${k} ${round(100 * c[k])}%`, color: STEEL_CSS[k], on: c[k] > 0.004 })));
    stage.say(h.hard, `${round(c.H)} HRC`);
    h.hard.position.set(X + (X > 2.2 ? -0.6 : 0.6), Y + 0.26, 0.4);
    stage.show(h.hard, true);
    stage.say(h.now, `${round(c.T)} °C after ${clock(c.now)}`);
    h.now.position.set(min(2.1, max(-1.7, X)), ROD.y[0] - 0.24, 0.4);
    stage.show(h.now, true);
    stage.say(h.hint, 'Drag the yellow dot');
    h.hint.position.set(X > 0 ? X - 1.5 : X + 1.5, mid, 0.5);
    stage.show(h.hint, h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`T=T_q+(T_i-T_q)\,\mathrm{erf}\frac{x}{2\sqrt{\alpha t}}`, String.raw`t_{700}=\frac{x^2}{4\alpha u^2},\quad \dot T_{700}\propto\frac{1}{x^2}`],
  liveRows(s, c) {
    return total(`${fig(s.xmm)} mm in ${STEELS[s.steel].name.split(' ')[0]}`, `${round(c.H)} HRC`)
      + term('reaches 700 °C after', clock(c.t)) + term('cooling then at', `${fig(c.rate)} K/s`)
      + term('this steel needs', `${STEELS[s.steel].rc} K/s`) + term('martensite once cold', pct(c.f));
  },
  coach(s, c) {
    const { name, rc } = STEELS[s.steel];
    const steel = name.split(' ')[0];
    const real = 'A real spray takes heat at a limited rate, so the end is not at 20 °C from the first instant.';
    if (c.f > 0.9) return { title: 'Fast enough: martensite', body: `This point passes 700 °C at ${fig(c.rate)} K/s. ${steel} needs ${rc} K/s. Pearlite has no time to form. ${real}` };
    if (c.f < 0.1) return { title: 'Too slow: pearlite', body: `This point cools at only ${fig(c.rate)} K/s and ${steel} needs ${rc}. Carbon has time to move, so pearlite forms. A thick part of this steel has a soft middle. ${real}` };
    return { title: 'In between', body: `At ${fig(c.rate)} K/s part of this point changed to pearlite before it was cold. The rest became martensite. ${steel} makes half of each at ${rc} K/s. Alloying moves that depth further into the bar. ${real}` };
  },
});
