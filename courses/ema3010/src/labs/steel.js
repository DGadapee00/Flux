/**
 * Steel: one steel with 0.76% carbon, cooled from red heat. The learner draws its cooling path over the
 * time–temperature diagram with two handles, and a section fills with pearlite, bainite or martensite.
 * The model, what in it is chosen, and its two methods are in packages/subjects/src/matsci/steel.js.
 */
import { A1, COLD, CRITICAL, MS, NOSE, createSteelSection, endOf, firstTime, rateOf, steelAt, steppedSteel, temperatureOn, timeTo } from '@flux/subjects/matsci/steel.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { STEEL_CSS, createFace, patch, row, steelInk } from '../scene/section.js';
import { fig } from '../ui/format.js';

const { abs, log10, max, min, round } = Math;
const pct = (x) => `${fig(round(1000 * x) / 10)}%`;
/** On the picture a whole percent, so that four fit on a phone. The panel has the decimals. */
const whole = (x) => `${round(100 * x)}%`;
const deg = (T) => `${round(T)} °C`;
export const clock = (t) => (t < 120 ? `${fig(t)} s` : t < 7200 ? `${fig(t / 60)} min` : `${fig(t / 3600)} h`);
const LO = -1; // the picture starts 0.1 s after the steel passes 727 °C
const HI = 4.6;
const at = (rate, hold = COLD) => (A1 - hold) / rate;

const scenarios = [
  { id: 'water', short: 'Water', name: 'Quenched in water', cool: at(400), hold: COLD, wait: 0, u: 1, given: '' },
  { id: 'air', short: 'Slow', name: 'Cooled slowly, 2 K each second', cool: at(2), hold: COLD, wait: 0, u: 1, given: '' },
  { id: 'near', short: 'In between', name: 'Cooled at 60 K each second', cool: at(60), hold: COLD, wait: 0, u: 1, given: '' },
  { id: 'pearlite', short: 'Hold at 650', name: 'Quenched to 650 °C and held', cool: at(400, 650), hold: 650, wait: 40, u: 1, given: '' },
  { id: 'bainite', short: 'Hold at 320', name: 'Quenched to 320 °C and held', cool: at(400, 320), hold: 320, wait: 300, u: 1, given: '' },
];
const CUT = { x: [-2.95, 3.2], y: [-3.35, -1.08], nx: 360, ny: 133 };
const PARTS = ['austenite', 'pearlite', 'bainite', 'martensite'];
const timeAt = (s) => 10 ** (LO + s.u * (log10(endOf(s)) - LO));

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'time', unit: 'log scale', at: [-2.75, 3.2], bare: true, step: 1 }, y: { name: 'temperature', unit: '°C', at: [0.5, 3.12], step: 200 } });
  map.fit({ x: [LO, HI], y: [0, 880] }, true);
  // The two C-curves: the first 1% and the last.
  const curve = (f) => {
    const out = [];
    for (let T = A1 - 1; T >= MS; T -= 3) { const v = log10(timeTo(T, f)); if (v <= HI && v >= LO) out.push([v, T]); }
    return out;
  };
  const [start, finish] = [curve(0.01), curve(0.99)];
  const split = (list, warm) => list.filter(([, T]) => (warm ? T >= NOSE - 2 : T <= NOSE + 1));
  patch(stage, map, [...split(start, true), ...split(finish, true).reverse()], M.blue, 0.3);
  patch(stage, map, [...split(start, false), ...split(finish, false).reverse()], M.green, 0.26);
  patch(stage, map, [[LO, 0], [HI, 0], [HI, MS], [LO, MS]], M.white, 0.1);
  const lines = createLines(stage, { width: 2, opacity: 0.8, most: 500 });
  lines.draw(...[start, finish, [[LO, MS], [HI, MS]], [[LO, A1], [HI, A1]]].map((l) => l.map(([v, T]) => [map.X(v), map.Y(T), 0.02])));
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  for (const [t, name] of [[1, '1 s'], [10, '10 s'], [60, '1 min'], [600, '10 min'], [3600, '1 h']]) stage.tag(name, { cls: 'tick', rank: 5, x: map.X(log10(t)), y: 0.5 - 0.32 });
  const region = (text, t, T, color) => tag(text, { rank: 4, given: true, x: map.X(log10(t)), y: map.Y(T), z: 0.1, color });
  region('austenite', 0.5, 808, CSS.red);
  region('pearlite', 700, 640, CSS.blue);
  region('bainite', 1200, 400, CSS.green);
  region('martensite', 2200, 110);
  const beads = [stage.bead(0.12, M.yellow, false), stage.bead(0.12, M.gold, false)];
  return {
    stage, map, beads, holds: beads.map((b) => grip(b, 0.45)), section: createSteelSection(CUT.nx, CUT.ny), metal: createFace(stage, CUT),
    past: createLines(stage, { color: M.yellow, width: 4, opacity: 1, most: 260 }), ahead: createLines(stage, { color: M.yellow, width: 1.8, opacity: 0.45, most: 260 }),
    dot: stage.bead(0.085, M.white, false),
    shares: row(stage, PARTS.map((k, i) => tag('', { rank: i ? 8 : 6, answer: true })), CUT.y[1] + 0.26, [-2.95, 3.2]),
    now: tag('', { cls: 'part live', rank: 9, given: true, color: CSS.yellow }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    offered: true,
  };
}
const small = createSteelSection(120, 44);

export default defineScene({
  id: 'steel', exam: 'u3', title: 'Steel', hint: 'Drag the yellow dot to set how fast and how far the steel cools. Drag the orange dot to hold it there longer.', gapLimit: 1e-2, scenarios,
  scene: {
    views: { path: { label: 'Cooling', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 3.62, h: 3.72 } },
    hand: {
      parts: (h) => [{ grip: h.holds[0], axis: 'xy', key: 'cool' }, { grip: h.holds[1], axis: 'x', key: 'wait' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
        s.u = 1;
      },
      move(s, h, to, part) {
        if (part.key === 'wait') s.wait = max(0, 10 ** min(4.3, h.map.inv('x', to)) - s.cool);
        else {
          const T = round(h.map.inv('y', to.y));
          s.hold = T < 60 ? COLD : min(700, T);
          s.cool = 10 ** min(3.7, max(-0.6, h.map.inv('x', to.x)));
          if (s.hold > COLD && s.wait < 0.1 * s.cool) s.wait = s.cool;
        }
        s.u = 1;
      },
    },
  },
  sliders: [
    ['hold', 'Cool to (°C)', [COLD, 700, 1], CSS.yellow],
    ['cool', 'Time to cool there (s)', [-0.6, 3.7, 0.01], CSS.yellow, 1],
    ['wait', 'Time held there (s)', [-0.5, 4.3, 0.01], CSS.gold, 1],
  ],
  hidden: (s, key) => key === 'wait' && s.hold <= COLD,
  get: (s, key) => (key === 'hold' ? s.hold : log10(max(key === 'wait' ? 0.32 : 0.1, s[key]))),
  set(s, key, v) {
    s[key] = key === 'hold' ? v : 10 ** v;
    if (key === 'hold' && v > COLD && s.wait < 0.4) s.wait = 10;
    s.u = 1;
    s.run.playing = false;
  },
  note: 'One steel, 0.76% carbon. Time counts from when it passes 727 °C. The curves have the shape of a measured diagram, but their times are chosen, not measured. The section is a drawing. Its areas are the computed shares.',
  ...mover('u', { from: 0, to: 1, watch: 10 }),
  sweep: () => ({ key: 'u', lo: 0, hi: 1 }),
  compute(s) {
    const c = steelAt(s, timeAt(s));
    return { ...c, hold: s.hold, cool: s.cool, wait: s.wait, cold: c.T <= COLD + 0.5, critical: CRITICAL };
  },
  verify(s, c) {
    const two = steppedSteel(s, c.t, 1200);
    const count = [0, 0, 0, 0];
    for (const p of small.draw(c)) count[p]++;
    return max(...PARTS.map((k, i) => max(10 * abs(two[k] - c[k]), abs(count[i] / (120 * 44) - c[k]))));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, map } = h;
    map.face(ctx);
    const place = (t, z = 0.1) => [map.X(max(LO, min(HI, log10(max(t, 1e-9))))), map.Y(temperatureOn(s, t)), z];
    const end = endOf(s);
    // Points even in log time, with extra ones round the two corners.
    const run = (a, b) => {
      const list = Array.from({ length: 90 }, (_, i) => 10 ** (log10(a) + ((log10(b) - log10(a)) * i) / 89));
      for (const t of [s.cool, s.cool + s.wait, ...Array.from({ length: 12 }, (_, i) => s.cool + s.wait + ((end - s.cool - s.wait) * i) / 12)]) if (t > a && t < b) list.push(t);
      return list.sort((p, q) => p - q).map((t) => place(t));
    };
    const from = 10 ** LO;
    h.past.draw(c.t > from ? run(from, c.t) : []);
    h.ahead.draw(c.t < end * 0.999 ? run(max(from, c.t), end) : []);
    h.beads[0].position.set(...place(s.cool, 0.3));
    h.beads[1].position.set(...place(s.cool + s.wait, 0.32));
    h.beads[1].visible = s.hold > COLD;
    h.holds[0].visible = !ctx.blind;
    h.holds[1].visible = !ctx.blind && s.hold > COLD;
    h.dot.visible = s.u < 1;
    h.dot.position.set(...place(c.t, 0.4));
    if (!ctx.blind) {
      h.section.draw(c);
      h.metal.paint([c.pearlite, c.bainite, c.martensite, c.Tp].map((v) => v.toFixed(4)).join(), steelInk(h.section));
    }
    h.shares(PARTS.map((k) => ({ text: `${k} ${whole(c[k])}`, color: STEEL_CSS[k], on: c[k] > 0.004 })));
    const [x, y] = place(c.t);
    stage.say(h.now, c.cold ? `${clock(c.t)}` : `${deg(c.T)}, ${clock(c.t)}`);
    h.now.position.set(min(2.4, x + 0.75), y + 0.3, 0.4);
    stage.show(h.now, true);
    stage.say(h.hint, 'Drag the yellow dot');
    h.hint.position.set(map.X(2.4), map.Y(808), 0.5);
    stage.show(h.hint, h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`f=1-\exp\!\left[-\beta\left(\frac{t}{t_1}\right)^{3}\right]`, String.raw`M=(1-f)\left(1-e^{-0.011(230-T)}\right)`],
  liveRows(s, c) {
    return total(c.cold ? 'cold after' : deg(c.T), clock(c.t))
      + PARTS.filter((k) => c[k] > 0.0005).map((k) => term(k, pct(c[k]), STEEL_CSS[k])).join('')
      + term('cooling at first', `${fig(c.rate)} K/s`)
      + (c.cold ? term('hardness', `${round(c.hardness)} HRC`) : '');
  },
  coach(s, c) {
    if (c.T > MS && c.pearlite + c.bainite < 0.01) return { title: 'Still austenite', body: `Below 727 °C the steel would rather be ferrite and cementite, but carbon has to move to make them. At ${deg(c.T)} the first 1% takes ${clock(firstTime(min(A1 - 1, c.T)))}.` };
    if (!c.cold && c.T > MS) return { title: c.bainite > c.pearlite ? 'Bainite is growing' : 'Pearlite is growing', body: c.bainite > c.pearlite ? 'It is too cold here for carbon to travel far, so it settles in fine specks between needles of ferrite.' : 'Carbon moves out of the ferrite into the cementite beside it. The two grow side by side as layers, starting on the old grain boundaries.' };
    if (!c.cold) return { title: 'Martensite is forming', body: 'Below 230 °C the iron shears into a new crystal with the carbon still trapped in it. This needs no time, only cold: each degree changes a little more.' };
    if (c.martensite > 0.85 && c.pearlite + c.bainite < 0.01) return { title: 'Hard and brittle', body: `At ${fig(c.rate)} K/s the path passed the nose before 1% could change. ${pct(c.martensite)} is martensite. The other ${pct(c.austenite)} is austenite that would need a colder bath. A shaft like this is reheated a little, tempered, before use.` };
    if (c.bainite > 0.5) return { title: 'Bainite', body: `The hold at ${deg(c.hold)} made it. It is as hard as ${round(c.hardness)} HRC and tougher than martensite of the same hardness, because no brittle plates formed.` };
    if (c.pearlite > 0.9) return { title: 'Pearlite', body: `It formed near ${deg(c.Tp)}. Warmer pearlite has wide layers and is softer. Colder pearlite has fine layers and is harder. This one is about ${round(c.hardness)} HRC.` };
    return { title: 'A mixture', body: `Part of the steel changed on the way down. What was left at 230 °C sheared into martensite. To miss the nose this steel must cool faster than about ${round(c.critical)} K/s.` };
  },
});
