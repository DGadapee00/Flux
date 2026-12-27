/**
 * Creep: a turbine blade pulled by its own spin, stretching in the heat until it touches the casing, under its strain
 * against time. The learner drags the hours along, and the thermometer.
 *
 * Shows that a hot metal keeps stretching under a load it could hold for ever when cold, and that a little more heat
 * costs most of the life. The life is checked by marching the strain from its rate
 * (packages/subjects/src/matsci/creep.js).
 */
import { ALLOY, creepClosed, creepNumeric, strainBySteps } from '@flux/subjects/matsci/creep.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { ladder } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { fig, sci } from '../ui/format.js';

const { abs, max, min, round } = Math;
const scenarios = [
  { id: 'base', short: '850 °C', name: '850 °C, 200 MPa', TC: 850, sigma: 200, u: 0.8 },
  { id: 'hotter', short: '950 °C', name: '950 °C, 200 MPa', TC: 950, sigma: 200, u: 0.8 },
  { id: 'cooler', short: '750 °C', name: '750 °C, 200 MPa', TC: 750, sigma: 200, u: 0.8 },
  { id: 'heavy', short: 'Twice the pull', name: '850 °C, 400 MPa', TC: 850, sigma: 400, u: 0.8 },
];
const [TLO, THI] = [700, 1000];
const LONG = 100; // mm of blade
const MORE = 15; // how many times too large the stretch is drawn
const ROOT = -2.05;
const PER = 2.75 / LONG; // scene units for each mm
const Y = -2.1;
const WALL = ROOT + PER * LONG * (1 + MORE * ALLOY.limit);
const HEAT = { x: 2.75, y: [-3.1, -1.25] };
const heatY = (T) => HEAT.y[0] + ((T - TLO) / (THI - TLO)) * (HEAT.y[1] - HEAT.y[0]);
/** Hours in words a person uses. */
const span = (h) => (h >= 20000 ? `${fig(h / 8766)} years` : `${fig(h)} h`);

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'time', unit: 'h', at: [-2.6, 3.15] }, y: { name: 'strain', unit: '%', times: 100, at: [0.52, 3.1], step: 0.5 } });
  const line = (o) => createLines(stage, { most: 300, ...o });
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  const [dot, hot] = [stage.bead(0.13, M.yellow), stage.bead(0.15, M.red, false)];
  const metal = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.3 });
  const box = (w, t, x, color) => { const o = stage.add(new THREE.Mesh(new THREE.BoxGeometry(w, t, 0.3), metal(color))); o.position.set(x, Y, 0); return o; };
  const disc = box(0.55, 2, ROOT - 0.27, 0x4b4a4c);
  const casing = box(0.22, 2.2, WALL + 0.11, 0x6b6a6c);
  // The blade: wide at the root and slim at the tip, one unit long, and scaled as it stretches.
  const shape = new THREE.Shape([[0, -0.46], [1, -0.3], [1, 0.3], [0, 0.46]].map(([x, y]) => new THREE.Vector2(x, y)));
  const blade = stage.add(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }), metal(0xb8b4ae)));
  blade.position.set(ROOT, Y, 0);
  const arrow = stage.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(ROOT + 0.5, Y, 0.35), 1, M.white, 0.2, 0.16));
  return {
    stage, map, dot, hot, disc, casing, blade, arrow, pick: grip(dot, 0.42), heat: grip(hot, 0.42),
    whole: line({ color: M.yellow, width: 1.8, opacity: 0.42, answer: true }), past: line({ color: M.yellow, width: 4, opacity: 1, answer: true }), limit: line({ color: M.white, width: 1.5, opacity: 0.6 }), steady: line({ color: M.blue, width: 1.6, opacity: 0.8, answer: true }),
    tube: line({ color: M.white, width: 7, opacity: 0.22 }), mercury: line({ color: M.red, width: 7, opacity: 0.95 }),
    tags: {
      now: tag('', { cls: 'part live', rank: 9, answer: true, color: CSS.yellow }), T: tag('', { cls: 'part live', rank: 8, given: true, color: CSS.red }), limit: tag('touches the casing', { rank: 6, given: true }),
      gap: tag('', { rank: 7, answer: true, color: CSS.yellow }), pull: tag('', { rank: 7, given: true }), steady: tag('steady rate', { rank: 5, answer: true, color: CSS.blue }), casing: tag('casing', { rank: 4, given: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'creep', exam: 'u4', title: 'Creep', hint: 'Drag the yellow bead along the hours and watch the gap. Then drag the red bead and change the heat.', gapLimit: 1e-4, scenarios,
  scene: {
    views: { blade: { label: 'Blade', flat: true, dir: [0, 0, 1], at: [0, -0.08, 0], w: 3.62, h: 3.72 } },
    hand: {
      parts: (h) => [{ grip: h.pick, axis: 'x' }, { grip: h.heat, axis: 'y', hot: true }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, at, part) {
        if (part.hot) s.TC = 5 * round(min(THI, max(TLO, TLO + ((at - HEAT.y[0]) / (HEAT.y[1] - HEAT.y[0])) * (THI - TLO))) / 5);
        else s.u = min(1, max(0, h.map.inv('x', at) / creepClosed(s).lifeH));
      },
    },
  },
  sliders: [
    ['TC', 'Temperature (°C)', [TLO, THI, 5], CSS.red],
    ['sigma', 'Pull (MPa)', [100, 400, 5]],
  ],
  set(s, key, v) {
    s[key] = v;
    s.run.playing = false;
  },
  note: 'The blade is 100 mm long with 2 mm to spare. Its stretch is drawn 15 times too large. The constants are model values for a nickel alloy: n = 5 and Q = 300 kJ/mol. The last stage, when holes open between the grains and the rate climbs, is left out.',
  // Play runs the engine until the blade touches.
  ...mover('u', { from: 0, to: 1, watch: 10 }),
  sweep: (s) => ({ key: 'TC', lo: TLO, hi: THI }),
  compute(s) {
    const { eps, ...p } = creepClosed(s);
    const hours = s.u * p.lifeH;
    const e = eps(3600 * hours);
    return { ...p, hours, e, gap: LONG * (ALLOY.limit - e), touched: s.u >= 1 - 1e-9, share: s.sigma / ALLOY.sy, early: ALLOY.ep * (1 - Math.exp((-3600 * hours) / ALLOY.tau)) };
  },
  verify: (s, c) => max(abs(creepNumeric(s) - c.life) / c.life, abs(strainBySteps(s, c.hours) - c.e) / c.e),
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, map, tags } = h;
    const long = ladder(1.04 * c.lifeH);
    if (h.was !== s.scenarioId) map.fit({ x: [0, long], y: [0, 0.024] }, true);
    h.was = s.scenarioId;
    map.fit({ x: [0, long] });
    map.face(ctx);
    const P = (t, e, z = 0.08) => [map.X(t), map.Y(e), z];
    const { eps, elastic, rate } = creepClosed(s);
    const curve = (to, z) => Array.from({ length: 121 }, (_, i) => { const t = to * (i / 120) ** 2; return P(t, eps(3600 * t), z); });
    h.whole.draw(curve(c.lifeH));
    h.past.draw([P(0, 0, 0.1), P(0, elastic, 0.1)], curve(c.hours, 0.1));
    h.limit.draw(...Array.from({ length: 26 }, (_, i) => [P((long * i) / 26, ALLOY.limit, 0.04), P((long * (i + 0.55)) / 26, ALLOY.limit, 0.04)]));
    h.steady.draw([P(0, elastic + ALLOY.ep, 0.06), (() => { const end = min(c.life, (ALLOY.limit - elastic - ALLOY.ep) / rate); return P(end / 3600, elastic + ALLOY.ep + rate * end, 0.06); })()]);
    h.dot.position.set(...P(c.hours, c.e, 0.3));

    const stretch = ctx.blind ? 0 : c.e;
    const tip = ROOT + PER * LONG * (1 + MORE * stretch);
    h.blade.scale.set(tip - ROOT, 1, 1);
    h.blade.material.emissive.setHex(M.red).multiplyScalar(0.12 + 0.6 * ((s.TC - TLO) / (THI - TLO)));
    h.arrow.setLength(0.4 + 1.5 * (s.sigma / 400), 0.2, 0.16);
    h.hot.position.set(HEAT.x, heatY(s.TC), 0.2);
    h.tube.draw([[HEAT.x, HEAT.y[0], 0], [HEAT.x, HEAT.y[1], 0]]);
    h.mercury.draw([[HEAT.x, HEAT.y[0], 0.05], [HEAT.x, heatY(s.TC), 0.05]]);
    h.pick.visible = h.heat.visible = !ctx.blind;

    const put = (t, words, x, y, on = true) => { stage.say(t, words); t.position.set(x, y, 0.4); stage.show(t, on); };
    const [X, Yd] = h.dot.position.toArray();
    put(tags.now, `${span(c.hours)}`, min(2.6, X + 0.35), Yd - 0.32);
    put(tags.limit, 'touches the casing', -1.55, map.Y(ALLOY.limit) + 0.17);
    put(tags.steady, 'steady rate', map.X(0.3 * c.lifeH) + 0.75, map.Y(elastic + ALLOY.ep + 0.3 * rate * c.life) - 0.2, c.hours < 0.05 * c.lifeH || c.hours > 0.55 * c.lifeH);
    put(tags.gap, c.touched ? 'it touches' : `gap ${fig(max(0, c.gap))} mm`, WALL - 0.8, Y + 0.75);
    put(tags.pull, `pull ${fig(s.sigma)} MPa`, ROOT + 1, Y - 0.72);
    put(tags.casing, 'casing', WALL + 0.1, Y - 1.25);
    put(tags.T, `${fig(s.TC)} °C`, HEAT.x + 0.05, HEAT.y[1] + 0.3);
    put(tags.hint, 'Drag a bead', min(2.2, X + 0.3), Yd - 0.85, h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`\dot\varepsilon=A\sigma^n e^{-Q/R\textcolor{#fc6255}{T}}`, String.raw`\varepsilon=\frac{\sigma}{E}+\varepsilon_p(1-e^{-t/\tau})+\dot\varepsilon\,t`],
  liveRows(s, c) {
    return total('touches after', span(c.lifeH)) + term('hours so far', span(c.hours), CSS.yellow) + term('strain now', `${fig(100 * c.e)}%`, CSS.yellow) + term('gap left', `${fig(max(0, c.gap))} mm`)
      + term('steady rate', `${sci(c.rate, 2)} per s`, CSS.blue) + term('pull ÷ yield strength', `${fig(100 * c.share)}%`);
  },
  coach(s, c) {
    if (c.touched) return { title: 'It touches the casing', body: `It took ${span(c.lifeH)} at ${fig(100 * c.share)}% of the yield strength. Nothing broke. The blade grew until it no longer fitted.` };
    if (c.hours < 0.04 * c.lifeH) return { title: 'It springs, then settles', body: `The load stretches the blade by ${fig(100 * c.elastic)}% at once, and that much would come back. Then it creeps fast at first and slows, as its dislocations get in each other’s way.` };
    if (s.TC >= 930) return { title: 'Heat costs the most', body: `At ${fig(s.TC)} °C atoms jump often, so dislocations climb past what blocks them. The blade lasts ${span(c.lifeH)}. Fifty degrees cooler it would last ${span(creepClosed({ TC: s.TC - 50, sigma: s.sigma }).lifeH)}.` };
    return { title: 'Steady creep', body: `Dislocations tangle as fast as the heat frees them, so the strain goes up in a straight line. The pull is only ${fig(100 * c.share)}% of what makes this alloy yield. Cold, the blade could hold it for ever.` };
  },
});
