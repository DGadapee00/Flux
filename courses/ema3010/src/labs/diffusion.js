/**
 * Diffusion: carbon soaking into the skin of a steel part in a furnace. Its level stands over depth and time. The
 * learner drags time along its axis, or drags the case deeper and reads the furnace temperature that would take.
 *
 * Shows that every level moves in as the square root of time, and that temperature acts far more steeply, through D.
 * The third axis is time. The surface is the error-function solution of Fick's second law. The second method solves
 * the law on a grid and adds up the carbon that went in (packages/subjects/src/matsci/diffusion.js).
 */
import { CARBON_IN_GAMMA, carburize, carburizeNumeric, diffusivity, erf, temperatureFor, uptake, uptakeNumeric } from '@flux/subjects/matsci/diffusion.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, THREE, createStage, grip, markAnswer } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { fig, sci } from '../ui/format.js';

const { abs, max, min, round, sqrt } = Math;
const scenarios = [
  { id: 'base', short: '900 °C, 4 h', name: '900 °C for 4 hours', TC: 900, hours: 4 },
  { id: 'long', short: '900 °C, 16 h', name: '900 °C for 16 hours', TC: 900, hours: 16 },
  { id: 'hot', short: '1000 °C, 4 h', name: '1000 °C for 4 hours', TC: 1000, hours: 4 },
  { id: 'short', name: '850 °C for half an hour', TC: 850, hours: 0.5 },
];
const [C0, CS, CX] = [0.2, 1.0, 0.6];
const DEEP = 2; // mm
const LONG = 16; // h
const [TLO, THI] = [820, 1100];
const [NX, NT] = [56, 48];
const HOURS = Array.from({ length: NT + 1 }, (_, j) => LONG * (j / NT) ** 2); // finer early, where it moves fast
const [low, high] = [new THREE.Color(0x1b2a33), new THREE.Color(M.gold)];

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, {
    x: { name: 'depth', unit: 'mm', at: [-2.7, 2.9], step: 0.5 }, y: { name: 'carbon', unit: '%', at: [-1.7, 1.75], step: 0.2 },
    z: { name: 'time', unit: 'h', at: [2.3, -2.5], step: 4 },
  });
  map.fit({ x: [0, DEEP], y: [0, 1.1], z: [0, LONG] }, true);
  const geo = new THREE.BufferGeometry();
  const count = (NX + 1) * (NT + 1);
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * count), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(3 * count), 3));
  const index = [];
  for (let j = 0; j < NT; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i; index.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1); }
  geo.setIndex(index);
  const sheet = stage.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })));
  sheet.frustumCulled = false;
  markAnswer(sheet);
  const line = (o) => createLines(stage, { most: 400, ...o });
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  const beads = [stage.bead(0.14, M.yellow, false), stage.bead(0.14, M.red)];
  for (const o of beads) { Object.assign(o.material, { depthTest: false, transparent: true }); o.renderOrder = 5; }
  return {
    stage, map, geo, sheet, beads, holds: beads.map((b) => grip(b, 0.42)),
    slices: line({ color: M.white, width: 1.2, opacity: 0.4, answer: true }), now: line({ color: M.yellow, width: 4.4, opacity: 1, answer: true }),
    front: line({ color: M.red, width: 3.4, opacity: 1, answer: true }), floor: line({ color: M.red, width: 1.8, opacity: 0.6, answer: true }),
    rail: line({ color: M.yellow, width: 1.6, opacity: 0.5 }),
    tags: {
      T: tag('', { cls: 'part live', rank: 9, given: true, color: CSS.red }), t: tag('', { cls: 'part live', rank: 8, given: true, color: CSS.yellow }),
      x: tag('', { cls: 'part live', rank: 8, answer: true, color: CSS.red }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'diffusion', exam: 'u2', title: 'Diffusion', hint: 'Drag the yellow bead along the time axis. Then drag the red bead sideways and watch the furnace temperature.', gapLimit: 5e-3, scenarios,
  scene: {
    views: {
      surface: { label: 'Depth and time', dir: [0.62, 0.62, 1], at: [-0.1, -0.25, 0], w: 4.3, h: 3.2 },
      side: { label: 'At one time', flat: true, dir: [0, 0, 1], at: [0.05, -0.2, 0], w: 3.4, h: 2.9 },
      above: { label: 'From above', flat: true, dir: [0, 1, 0.0001], at: [0, 0, 0], w: 3.4, h: 3.4 },
    },
    hand: {
      parts: (h) => [{ grip: h.holds[1], axis: 'x', case: true }, { grip: h.holds[0], axis: 'z' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, at, part) {
        if (part.case) s.TC = min(THI, max(TLO, round(temperatureFor({ depth: max(0.02, h.map.inv('x', at)) * 1e-3, hours: s.hours }))));
        else s.hours = min(LONG, max(0.25, round(4 * h.map.inv('z', at)) / 4));
      },
    },
  },
  sliders: [
    ['hours', 'Time in the furnace (h)', [0.25, LONG, 0.25], CSS.yellow],
    ['TC', 'Furnace temperature (°C)', [TLO, THI, 1], CSS.red],
  ],
  set(s, key, v) {
    s[key] = v;
    s.run.playing = false;
  },
  note: `Steel with 0.2% carbon, its surface held at 1.0%. The case is counted to where the carbon is 0.6%. For carbon in hot iron, D₀ = ${sci(CARBON_IN_GAMMA.D0, 2)} m²/s and Q = ${CARBON_IN_GAMMA.Qd / 1000} kJ/mol, a common textbook pair.`,
  // Play keeps the part in the furnace for the scenario's time.
  ...mover('hours', { from: 0.02, to: (s) => scenarios.find((x) => x.id === s.scenarioId)?.hours ?? 4, watch: 7 }),
  sweep: () => ({ key: 'hours', lo: 0.5, hi: LONG }),
  compute(s) {
    const a = carburize({ TC: s.TC, hours: s.hours, C0, Cs: CS, Cx: CX });
    return { D: a.D, t: a.t, ell: a.ell, z: a.z, depth: a.depth, C: a.C, depthMM: a.depth * 1e3, uptake: uptake(a.D, a.t, 1) * 1e3, quarter: a.depth * 500, slope: ((CS - C0) / sqrt(Math.PI * a.D * a.t)) * 1e-3 };
  },
  verify(s, c) {
    const n = carburizeNumeric({ TC: s.TC, hours: s.hours });
    return max(abs(n.depth - c.depth) / c.depth, abs(uptakeNumeric({ TC: s.TC, hours: s.hours }) * 1e3 - c.uptake) / c.uptake);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, map, tags } = h;
    const seen = map.face(ctx);
    const D = diffusivity(s.TC);
    const level = (x, hr) => (hr <= 0 ? (x <= 0 ? CS : C0) : CS - (CS - C0) * erf((x * 1e-3) / (2 * sqrt(D * hr * 3600))));
    const P = (x, y, hr, lift = 0) => [map.X(x), map.Y(y) + lift, map.Z(hr)];
    const profile = (hr, lift) => Array.from({ length: 90 }, (_, i) => { const x = DEEP * (i / 89) ** 1.6; return P(x, level(x, hr), hr, lift); });
    if (h.TC !== s.TC) {
      h.TC = s.TC;
      const [pos, col] = [h.geo.attributes.position, h.geo.attributes.color];
      const q = new THREE.Color();
      HOURS.forEach((hr, j) => {
        for (let i = 0; i <= NX; i++) {
          const x = DEEP * (i / NX) ** 1.6;
          const C = level(x, hr);
          const k = j * (NX + 1) + i;
          pos.setXYZ(k, ...P(x, C, hr));
          q.copy(low).lerp(high, max(0, (C - C0) / (CS - C0)) ** 0.8);
          col.setXYZ(k, q.r, q.g, q.b);
        }
      });
      pos.needsUpdate = col.needsUpdate = true;
    }
    // The surface is drawn up to now, a whole strip at a time. The bright profile covers the last part of a strip.
    const strips = max(0, HOURS.findIndex((x) => x > s.hours) - 1);
    h.geo.setDrawRange(0, 6 * NX * (s.hours >= LONG ? NT : strips));
    h.sheet.visible = !seen.front;
    h.slices.draw(...[1, 2, 4, 8, 12, 16].filter((hr) => hr < s.hours).map((hr) => profile(hr, 0.01)));
    h.now.draw(profile(s.hours, 0.02));
    const reach = (hr) => 2e3 * c.z * sqrt(D * hr * 3600);
    const path = Array.from({ length: 60 }, (_, i) => s.hours * (i / 59) ** 2);
    h.front.draw(path.map((hr) => P(reach(hr), CX, hr, 0.03)));
    h.floor.draw(path.map((hr) => P(reach(hr), 0, hr)), [P(c.depthMM, 0, s.hours), P(c.depthMM, CX, s.hours)]);
    h.rail.draw([P(0, CS, 0), P(0, CS, LONG)]);
    h.beads[0].position.set(...P(0, CS, s.hours));
    h.beads[1].position.set(...P(min(DEEP, c.depthMM), CX, s.hours));
    h.holds[0].visible = !ctx.blind && !seen.front;
    h.holds[1].visible = !ctx.blind;
    const put = (t, words, [x, y, z], on = true) => { stage.say(t, words); t.position.set(x, y, z); stage.show(t, on); };
    const up = seen.above ? [0, 0, 0] : [0, 1, 0];
    put(tags.T, `furnace ${fig(s.TC)} °C`, seen.above ? [1.6, 2, -1.9] : seen.front ? [1.7, 1.75, 0] : [1.2, 2.05, -2.5]);
    const a = h.beads[0].position;
    put(tags.t, `${fig(s.hours)} h`, seen.above ? [a.x + 0.55, a.y, a.z - 0.25] : [a.x + (seen.front ? 0.55 : 0), a.y + 0.36 * up[1], a.z]);
    const b = h.beads[1].position;
    put(tags.x, `${fig(c.depthMM)} mm deep`, seen.above ? [min(1.8, b.x + 0.2), b.y, b.z + 0.35] : [min(1.9, b.x + 0.95), b.y + 0.22, b.z]);
    put(tags.hint, 'Drag a bead', seen.above ? [1.6, 2, 1.6] : seen.front ? [1.7, 1.35, 0] : [1.9, -0.6, 2.3], h.offered && !ctx.blind);
    return [];
  },
  law: () => [String.raw`\frac{C_s-C}{C_s-C_0}=\operatorname{erf}\frac{x}{2\sqrt{\textcolor{#fc6255}{D}\,\textcolor{#f4d345}{t}}}`, String.raw`\textcolor{#fc6255}{D}=D_0\,e^{-Q/RT}`],
  liveRows(s, c) {
    return total('case depth, to 0.6%', `${fig(c.depthMM)} mm`) + term('time', `${fig(s.hours)} h`, CSS.yellow) + term('D', `${sci(c.D, 3)} m²/s`, CSS.red)
      + term('√(Dt)', `${fig(c.ell * 1e3)} mm`) + term('slope at the surface', `${fig(c.slope)} % per mm`);
  },
  coach(s, c) {
    if (s.hours < 0.5) return { title: 'Fast at first', body: 'The carbon falls from 1.0% to 0.2% over a thin skin, so the slope is steep and carbon pours in. As the skin thickens the slope eases and the flow slows. That is why the red line bends.' };
    if (s.TC > 1040) return { title: 'Hot: fast, at a price', body: `At ${fig(s.TC)} °C, D is ${fig(c.D / diffusivity(900))} times its value at 900 °C. A furnace this hot also lets the steel’s grains grow, which is why shops stay near 900 to 950 °C.` };
    return { title: 'Depth goes as the root of time', body: `After ${fig(s.hours)} h the case is ${fig(c.depthMM)} mm. A quarter of that time gives ${fig(c.quarter)} mm, half as deep. To double it needs four times as long. The model takes a deep part, a surface held at 1.0%, and one D for every carbon content.` };
  },
});
