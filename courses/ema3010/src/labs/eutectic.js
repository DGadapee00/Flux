/**
 * Lead and tin, cooled. The learner drags an alloy on the diagram; below it, a section of the metal grows
 * grains, and at 183 °C the last liquid turns into stripes. The model, its sources and its two methods are
 * in packages/subjects/src/matsci/eutectic.js.
 */
import { ALPHA, BETA, EUTECTIC, FLOOR, LINES, LIQUID, MELTS, TOP, cooledTo, createSection, eutecticState, hasEutectic, marchedLiquid, startOfFreezing, temperatureAt } from '@flux/subjects/matsci/eutectic.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { fig } from '../ui/format.js';

const { abs, max, min, round } = Math;
const pct = (x) => `${fig(round(1000 * x) / 10)}%`;
const tin = (w) => `${fig(round(10 * w) / 10)}% tin`;
const deg = (T) => `${round(T)} °C`;

const scenarios = [
  { id: 'lead', short: '40% tin', name: '40% tin, the rest lead', w0: 40, cool: cooledTo(40, 200), given: '' },
  { id: 'even', short: 'Eutectic', name: '61.9% tin, the eutectic', w0: 61.9, cool: cooledTo(61.9, 182.9) - 22, given: '' },
  { id: 'tin', short: '80% tin', name: '80% tin', w0: 80, cool: cooledTo(80, 192), given: '' },
  { id: 'little', short: '10% tin', name: '10% tin', w0: 10, cool: cooledTo(10, 280), given: '' },
];

const HUE = [M.red, M.blue, M.green];
const INK = [CSS.red, CSS.blue, CSS.green];
const NAME = ['liquid', 'α', 'β'];
const START = 14; // degrees of plain liquid before the first grain
const CUT = { x: [-2.95, 3.2], y: [-3.35, -1.08], nx: 360, ny: 133 };

/** A flat patch of the diagram, through points given as [% tin, °C]. */
function patch(stage, map, points, color, opacity) {
  const shape = new THREE.Shape(points.map(([w, T]) => new THREE.Vector2(map.X(w), map.Y(T))));
  return stage.add(new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })));
}
const flip = (line) => line.map(([T, w]) => [w, T]);

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'tin', unit: 'mass %', at: [-2.75, 3.2], n: 5 }, y: { name: 'temperature', unit: '°C', at: [0.5, 3.12], n: 4 } });
  map.fit({ x: [0, 100], y: [150, TOP] }, true);
  const L = Object.fromEntries(Object.entries(LINES).map(([k, line]) => [k, flip(line)]));
  patch(stage, map, [...L.alphaLiquid, ...[...L.betaLiquid].reverse(), [100, TOP], [0, TOP]], M.red, 0.13);
  patch(stage, map, [...L.alphaSolid, ...L.alphaLimit, [0, 150]], M.blue, 0.24);
  patch(stage, map, [...L.betaSolid, ...L.betaLimit, [100, 150]], M.green, 0.3);
  const lines = createLines(stage, { width: 2, opacity: 0.8 });
  lines.draw(...[...Object.values(L), [[EUTECTIC.alpha, EUTECTIC.T], [EUTECTIC.beta, EUTECTIC.T]]].map((l) => l.map(([w, T]) => [map.X(w), map.Y(T), 0.02])));

  // The section: one texture, painted again when the shares change.
  const pixels = new Uint8Array(CUT.nx * CUT.ny * 4).fill(255);
  const picture = new THREE.DataTexture(pixels, CUT.nx, CUT.ny);
  picture.magFilter = picture.minFilter = THREE.LinearFilter;
  picture.colorSpace = THREE.SRGBColorSpace;
  const [wide, tall] = [CUT.x[1] - CUT.x[0], CUT.y[1] - CUT.y[0]];
  const face = stage.add(new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map: picture })), true);
  face.position.set((CUT.x[0] + CUT.x[1]) / 2, (CUT.y[0] + CUT.y[1]) / 2, 0);
  const rim = createLines(stage, { width: 1.8, opacity: 0.6 });
  rim.draw([[CUT.x[0], CUT.y[0], 0.05], [CUT.x[1], CUT.y[0], 0.05], [CUT.x[1], CUT.y[1], 0.05], [CUT.x[0], CUT.y[1], 0.05], [CUT.x[0], CUT.y[0], 0.05]]);

  const arm = () => createLines(stage, { width: 7, opacity: 1, answer: true, most: 4 });
  const point = stage.bead(0.12, M.yellow, false);
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  const region = (text, w, T, color) => tag(text, { rank: 4, given: true, x: map.X(w), y: map.Y(T), z: 0.1, color });
  region('all liquid', 62, 300, CSS.red);
  region('α', 5.5, 215, CSS.blue);
  region('α + β', 50, 165);
  region('β', 103, 195, CSS.green);
  return {
    stage, map, point, hold: grip(point, 0.5), section: createSection(CUT.nx, CUT.ny), pixels, picture,
    path: createLines(stage, { color: M.yellow, width: 1.6, opacity: 0.45, most: 40 }),
    arms: [arm(), arm()], ends: [0, 1].map(() => stage.bead(0.075, M.white)),
    tags: {
      now: tag('', { cls: 'part live', rank: 9, given: true, color: CSS.yellow }), grains: tag('', { rank: 8, answer: true }), liquid: tag('', { rank: 8, answer: true, color: CSS.red }), stripes: tag('', { rank: 8, answer: true }),
      wait: tag('', { rank: 6, answer: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
}

/** The same three colours in the metal, set apart in brightness so that thin stripes still read: α dark, β light. */
const RGB = [[M.red, 0x000000, 0.3], [M.blue, 0x0b1a24, 0.62], [M.green, 0xffffff, 0.5]].map(([c, to, f]) => [16, 8, 0].map((k) => Math.round(((c >> k) & 255) * (1 - f) + ((to >> k) & 255) * f)));
function paint(h, c) {
  const key = [c.w0, c.first, c.done, c.stripes, c.firstPhase].join();
  if (key === h.painted) return;
  h.painted = key;
  const phase = h.section.draw(c);
  for (let k = 0; k < phase.length; k++) {
    const [r, g, b] = RGB[phase[k]];
    h.pixels[4 * k] = r;
    h.pixels[4 * k + 1] = g;
    h.pixels[4 * k + 2] = b;
  }
  h.picture.needsUpdate = true;
}

const small = createSection(120, 44);
/** Change the alloy and keep its temperature. */
function retune(s, w0) {
  const { T, done } = temperatureAt(s.w0, s.cool);
  const same = hasEutectic(w0) === hasEutectic(s.w0) && done > 0 && done < 1;
  s.w0 = w0;
  if (!same) s.cool = cooledTo(w0, T);
}

export default defineScene({
  id: 'eutectic', exam: 'u3', title: 'Eutectic', hint: 'Drag the yellow dot sideways to change the alloy and down to cool it. Watch the metal below.', gapLimit: 5e-4, scenarios,
  scene: {
    views: { cool: { label: 'Cooling', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 3.62, h: 3.72 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'xy' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, at) {
        retune(s, round(10 * min(100, max(0, h.map.inv('x', at.x)))) / 10);
        s.cool = cooledTo(s.w0, round(min(TOP, max(FLOOR, h.map.inv('y', at.y)))));
      },
    },
  },
  sliders: [
    ['w0', 'Tin in the alloy (mass %)', [0, 100, 0.1], CSS.yellow],
    ['T', 'Temperature (°C)', [FLOOR, TOP, 1]],
  ],
  get: (s, key) => (key === 'T' ? round(10 * temperatureAt(s.w0, s.cool).T) / 10 : s.w0),
  set(s, key, v) {
    if (key === 'w0') retune(s, v);
    else {
      s.cool = cooledTo(s.w0, v);
      s.run.playing = false;
    }
  },
  note: 'The section is a drawing, not a photograph. Its areas are the computed shares by mass. A photograph shows volume, and lead is denser, so its lead-rich part would look smaller.',
  ...mover('cool', { from: (s) => cooledTo(s.w0, min(TOP, startOfFreezing(s.w0) + START)), to: (s) => cooledTo(s.w0, 172), watch: 12 }),
  sweep: (s) => ({ key: 'cool', lo: 0, hi: cooledTo(s.w0, FLOOR) }),
  compute(s) {
    const c = eutecticState({ w0: s.w0, ...temperatureAt(s.w0, s.cool) });
    return { ...c, liquid: c.W[LIQUID], alpha: c.W[ALPHA], beta: c.W[BETA], wLiquid: c.w[LIQUID], wGrain: c.w[c.firstPhase] };
  },
  verify(s, c) {
    const melt = abs(marchedLiquid(s.w0, c.T) - c.melt);
    const count = [0, 0, 0];
    for (const p of small.draw(c)) count[p]++;
    // The drawn section is counted cell by cell. A front part way across cuts stripes, so it is held to 3%.
    const off = max(...count.map((n, i) => abs(n / (120 * 44) - c.W[i])));
    return max(melt, off > (c.done > 0 && c.done < 1 ? 0.03 : 0.01) ? off : 0);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, map, tags } = h;
    map.face(ctx);
    const X = map.X(c.w0);
    const Y = map.Y(c.T);
    h.point.position.set(X, Y, 0.3);
    h.hold.visible = !ctx.blind;
    h.path.draw([[X, map.Y(TOP), 0.05], [X, Y, 0.05]]);
    if (!ctx.blind) paint(h, c);

    // The tie line. The arm on the far side from a phase is as long as that phase's share.
    const split = c.first > 0 && c.melt > 0 && c.done < 1;
    const [g, l] = [map.X(c.w[c.firstPhase]), map.X(c.w[LIQUID])];
    h.arms[0].draw(...(split ? [[[g, Y, 0.1], [X, Y, 0.1]]] : []));
    h.arms[1].draw(...(split ? [[[X, Y, 0.1], [l, Y, 0.1]]] : []));
    h.arms[0].o.material.color.set(HUE[LIQUID]);
    h.arms[1].o.material.color.set(HUE[c.firstPhase]);
    h.ends.forEach((o, i) => { o.visible = split; o.position.set(i ? l : g, Y, 0.2); });

    stage.say(tags.now, deg(c.T));
    const right = c.w0 < 82;
    tags.now.position.set(X + (right ? 0.5 : -0.5), Y + 0.3, 0.4);
    stage.show(tags.now, true);
    const row = CUT.y[1] + 0.26;
    const put = (o, text, x, on, color) => {
      stage.say(o, text);
      o.position.set(x, row, 0.4);
      if (color) o.element.style.color = color;
      stage.show(o, on);
    };
    put(tags.grains, `${NAME[c.firstPhase]} grains ${pct(c.first)}`, -2.1, c.first > 0, INK[c.firstPhase]);
    put(tags.liquid, `liquid ${pct(c.liquid)}`, 0.3, c.liquid > 1e-6);
    put(tags.stripes, `α + β stripes ${pct(c.stripes)}`, 2.3, c.stripes > 0);
    stage.say(tags.wait, 'waits at 183 °C');
    tags.wait.position.set(map.X(c.w0 > 55 ? 38 : 78), map.Y(EUTECTIC.T) - 0.24, 0.4);
    stage.show(tags.wait, c.done > 0 && c.done < 1);
    stage.say(tags.hint, 'Drag the yellow dot');
    tags.hint.position.set(map.X(50), map.Y(325), 0.5);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`\textcolor{#fc6255}{W_L}=\frac{w_0-w_S}{w_L-w_S}`, String.raw`W_{\text{stripes}}=\textcolor{#fc6255}{W_L}\ \text{at}\ 183\,^\circ\text{C}`],
  liveRows(s, c) {
    const grain = c.firstPhase;
    return total('alloy', `${tin(c.w0)} at ${deg(c.T)}`)
      + (c.liquid > 1e-6 ? term('liquid', `${pct(c.liquid)}, ${tin(c.w[LIQUID])}`, CSS.red) : '')
      + (c.first > 0 ? term(`${NAME[grain]} grains`, `${pct(c.first)}, ${tin(c.w[grain])}`, INK[grain]) : '')
      + (c.stripes > 0 ? term('stripes', pct(c.stripes)) : '')
      + term('all α, lead-rich', pct(c.alpha), CSS.blue) + term('all β, tin-rich', pct(c.beta), CSS.green);
  },
  coach(s, c) {
    const g = NAME[c.firstPhase];
    const rich = c.firstPhase === ALPHA ? 'lead' : 'tin';
    if (c.melt === 1 && !c.done) {
      if (c.w0 === EUTECTIC.w) return { title: 'Still liquid', body: 'This alloy sits above the lowest point of the liquid region. It stays liquid all the way to 183 °C.' };
      return { title: 'All liquid', body: `This alloy starts to freeze at ${deg(c.starts)}. Pure lead freezes at ${deg(MELTS.lead)} and pure tin at ${deg(MELTS.tin)}.` };
    }
    if (c.melt === 0) return { title: 'One solid, no stripes', body: `The last liquid froze above 183 °C. Every grain is ${g} with ${tin(c.w0)}. Stripes need liquid left at 183 °C.` };
    if (c.done === 0) return { title: `${g} grains grow in the liquid`, body: `The grains are rich in ${rich}, so the liquid left behind loses ${rich}. It now holds ${tin(c.w[LIQUID])}. Cool it further and its point slides down toward 61.9% tin.` };
    if (c.done < 1) return { title: 'The last liquid freezes at 183 °C', body: 'The liquid holds 61.9% tin and turns into two solids at once. Lead and tin sort themselves over a short distance, so the solids grow side by side as stripes. The temperature waits until the liquid is gone.' };
    if (c.first === 0) return { title: 'Stripes all the way through', body: `This alloy is the eutectic. No grain froze early, so the whole metal is stripes: ${pct(c.alpha)} α and ${pct(c.beta)} β.` };
    return { title: 'Grains set in stripes', body: `The ${g} grains froze first, ${pct(c.first)} of the metal. The other ${pct(c.stripes)} was still liquid at 183 °C, and it became the stripes.` };
  },
});
