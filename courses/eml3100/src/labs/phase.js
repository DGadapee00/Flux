/**
 * Shows what heat does to one kilogram of a pure substance, on that substance's own surface of
 * pressure, volume and temperature. The state is held by one number on each path: h at constant
 * pressure, T in a rigid tank, v at constant temperature. The clock follows the heat added, so the
 * path is drawn at a steady rate of heating.
 *
 * Every state is IAPWS-IF97 water or the R-134a equation in the property library. verify() finds each
 * state again from two other properties, and checks Clapeyron's slope against the enthalpies.
 */
import { R134A, WATER, along, isobar, isochore, isotherm, phaseOf } from '@flux/subjects/thermo/fluids.js';
import { CSS, createStage, grip } from '@flux/shells/scene/stage.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { defineScene, term, total } from '../scene/lab.js';
import { createSurface } from '../scene/surface.js';
import { celsius, kilo, litres, num, pressure } from '../scene/units.js';
import { createVessel } from '../scene/vessel.js';

const C0 = 273.15;
const WATCH = 15; // seconds for one run
const FLUID = { water: WATER, r134a: R134A };
const KEY = { isobar: 'h', isochore: 'T', isotherm: 'v' };
const sat = (p, x) => { const { f, g } = WATER.sat(WATER.tsat(p)); return f.h + x * (g.h - f.h); };

const scenarios = [
  { id: 'boil', short: 'Open pan', name: 'Boiling at 100 kPa', fluid: 'water', path: 'isobar', p: 100e3, h: sat(100e3, 0.5) },
  { id: 'high', name: 'Boiling at 10 MPa', fluid: 'water', path: 'isobar', p: 10e6, h: sat(10e6, 0.5) },
  { id: 'super', short: 'Past critical', name: 'Heating at 25 MPa', fluid: 'water', path: 'isobar', p: 25e6, h: 2100e3 },
  { id: 'tank', short: 'Sealed tank', name: 'Rigid tank, mostly vapour by volume', fluid: 'water', path: 'isochore', v: 0.3396, T: C0 + 120 },
  { id: 'tank-liquid', short: 'Nearly full', name: 'Rigid tank, mostly liquid', fluid: 'water', path: 'isochore', v: 0.0015, T: C0 + 250 },
  { id: 'compress', short: 'Compressed', name: 'Compressing steam at 200 °C', fluid: 'water', path: 'isotherm', T: C0 + 200, v: 0.05 },
  // 340 g in 360 mL, chosen for the lab.
  { id: 'can', short: 'Refrigerant', name: 'A can of R-134a, 340 g in 360 mL', fluid: 'r134a', path: 'isochore', v: 0.36e-3 / 0.34, T: C0 + 20 },
];

/** Where each path runs. */
const ENDS = { water: { T: [C0 + 20, C0 + 600], p: [5e3, 5e7], top: 5e7 }, r134a: { T: [C0 - 20, C0 + 120], p: [5e4, 2e7], top: 1e7 } };
const kept = { key: '' };
/** The path through the present settings, and the facts the panels quote from it. */
function pathOf(s) {
  const fl = FLUID[s.fluid];
  const E = ENDS[s.fluid];
  const cold = s.path === 'isobar' ? fl.ph(s.p, s.h).T : s.T;
  const from = s.path === 'isotherm' ? 0 : Math.max(fl.Tmin, Math.min(E.T[0], cold < E.T[0] ? cold - 3 : E.T[0]));
  const key = [s.fluid, s.path, from, s.path === 'isobar' ? s.p : s.path === 'isochore' ? s.v : s.T].join();
  if (key === kept.key) return kept;
  const list = s.path === 'isobar' ? isobar(fl, s.p, from, E.T[1]) : s.path === 'isochore' ? isochore(fl, s.v, from, E.T[1], { top: E.top }) : isotherm(fl, s.T, ...E.p);
  const two = list.filter((r) => r.x !== undefined);
  return Object.assign(kept, { key, list, first: two[0], last: two.at(-1), end: list.at(-1), vMax: Math.max(...list.map((r) => r.v)) });
}
const onPath = (s) => along(pathOf(s).list, KEY[s.path], s[KEY[s.path]]);

/** The state the settings name, straight from the library. */
const stateOf = (s) => (s.path === 'isobar' ? FLUID[s.fluid].ph(s.p, s.h) : FLUID[s.fluid].tv(s.T, s.v));

const NAME = { liquid: ['liquid', CSS.blue], mixture: ['liquid + vapour', ''], vapour: ['vapour', CSS.gold], supercritical: ['supercritical', ''] };

function build(ctx) {
  const stage = createStage(ctx);
  const water = createSurface(stage, WATER);
  const trace = createTrace(stage);
  return {
    stage, trace,
    surfaces: { water },
    vessel: createVessel(),
    grip: grip(trace.dot, 0.55),
    live: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
    points: [],
    u: 0,
  };
}

/** Keep a label's box inside the free space by leaning it over. */
function lean(tag, { camera }, free) {
  const q = tag.position.clone().project(camera);
  const px = ((q.x + 1) / 2) * innerWidth;
  const half = tag.element.offsetWidth / 2 + 6;
  const over = Math.max(free.left + half - px, 0) - Math.max(px + half - free.right, 0);
  tag.center.x = 0.5 - Math.min(half, Math.max(-half, over)) / Math.max(1, 2 * half - 12);
}

export default defineScene({
  id: 'phase', exam: 'u1', title: 'Heating a substance', hint: 'Drag the yellow dot along its path.', scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.62, 0.46, 0.78], at: [-0.2, -0.3, 0], w: 6.5, h: 5.7 },
      pv: { label: 'P–v', flat: true, dir: [0, 0, 1], at: [-0.3, -0.2, 0], w: 5.7, h: 4 },
      tv: { label: 'T–v', flat: true, dir: [0, 1, 0.001], at: [-0.4, 0, 0.25], w: 5.7, h: 4.4 },
      pt: { label: 'P–T', flat: true, dir: [1, 0, 0.001], at: [0, -0.2, 0.2], w: 4.8, h: 4 },
    },
    hand: {
      parts: (h) => [{ grip: h.grip, track: () => ({ points: h.points, i: h.u }) }],
      down(s) {
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, i) {
        const { list } = pathOf(s);
        s.t = (WATCH * list[i].q) / list.at(-1).q;
        s[KEY[s.path]] = list[i][KEY[s.path]];
      },
    },
  },
  sliders: [
    ['lgp', 'Pressure (kPa)', (s) => [Math.log10(ENDS[s.fluid].p[0] * 2), Math.log10(4e7), 0.002], '', 1e-3],
    ['lgv', 'Tank volume (litres for each kg)', (s) => (s.fluid === 'water' ? [-2.96, 0.5, 0.005] : [-3.05, -1, 0.005]), '', 1e3],
    ['tc', 'Temperature held (°C)', [100, 500, 1]],
  ],
  hidden: (s, key) => key !== { isobar: 'lgp', isochore: 'lgv', isotherm: 'tc' }[s.path],
  get: (s, key) => (key === 'lgp' ? Math.log10(s.p || 1e5) : key === 'lgv' ? Math.log10(s.v || 1) : (s.T || C0) - C0),
  set(s, key, value) {
    // The same part of the way along the new path.
    const f = s.t / WATCH;
    if (key === 'lgp') s.p = 10 ** value;
    if (key === 'lgv') s.v = 10 ** value;
    if (key === 'tc') s.T = C0 + value;
    if (s.path === 'isobar') s.h = 1e6;
    else if (s.path === 'isochore') s.T = ENDS[s.fluid].T[0] + 1;
    s.t = f * WATCH;
    this.seek(s);
  },
  note: 'Drag the yellow dot along its path. Drag the empty space to turn the view.',
  figure: '<figure class="vessel"><figcaption><strong id="phase-volume"></strong><span id="phase-scale"></span></figcaption></figure>',
  /** The clock from the state: how much of the run's heat it has taken. */
  pace(s) {
    const { list } = pathOf(s);
    s.run.speed = 1;
    s.t = (WATCH * onPath(s).q) / list.at(-1).q;
  },
  /** The state from the clock. */
  seek(s) {
    const { list } = pathOf(s);
    s[KEY[s.path]] = along(list, 'q', (list.at(-1).q * s.t) / WATCH)[KEY[s.path]];
  },
  tick(dt, s) {
    if (!s.run.playing) return false;
    s.t += dt * s.run.rate;
    const stop = Math.min(WATCH, s.run.stopAt ?? WATCH);
    if (s.t >= stop) {
      s.t = stop;
      Object.assign(s.run, { playing: false, stopAt: null });
    }
    this.seek(s);
    return true;
  },
  replay(s) {
    if (s.t < WATCH * 0.9999) return;
    s.t = 0;
    this.seek(s);
  },
  /** What labs-check moves on each scenario, and how far. */
  sweep(s) {
    const { list } = pathOf(s);
    const key = KEY[s.path];
    const [a, b] = [list[0][key], list.at(-1)[key]].sort((m, n) => m - n);
    return { key, lo: a * (1 + 1e-9), hi: b * (1 - 1e-9), log: key === 'v' };
  },
  compute(s) {
    const fl = FLUID[s.fluid];
    const r = stateOf(s);
    const on = onPath(s);
    const b = r.p < fl.pc ? fl.sat(fl.tsat(r.p)) : null;
    return {
      phase: phaseOf(fl, r), T: r.T, p: r.p, v: r.v, u: r.u, h: r.h, s: r.s,
      x: r.x === undefined ? null : r.x,
      q: s.path === 'isotherm' ? null : on.q,
      Z: (r.p * r.v) / (fl.R * r.T),
      Tsat: b ? b.T : null,
      vf: b ? b.f.v : null, vg: b ? b.g.v : null, vfg: b ? b.g.v - b.f.v : null,
      hf: b ? b.f.h : null, hfg: b ? b.g.h - b.f.h : null,
    };
  },
  verify(s, c) {
    const fl = FLUID[s.fluid];
    const near = c.p > 0.9 * fl.pc && c.p < 1.35 * fl.pc && Math.abs(c.T / fl.Tc - 1) < 0.03;
    // Back again from the pair of properties this path does not use.
    const again = s.path === 'isobar' ? fl.tv(c.T, c.v) : fl.ph(c.p, c.h);
    const rel = (k) => Math.abs(again[k] / c[k] - 1);
    // Close to the critical point v changes without limit for a small change in p, so only p and h are held.
    const gaps = near ? [rel('p')] : [rel('p'), rel('T'), Math.min(rel('v'), 1)];
    if (c.Tsat && c.Tsat < 0.985 * fl.Tc) {
      const d = 1e-3;
      const slope = (fl.psat(c.Tsat + d) - fl.psat(c.Tsat - d)) / (2 * d);
      gaps.push(Math.abs(slope / (c.hfg / (c.Tsat * c.vfg)) - 1));
    }
    return Math.max(...gaps);
  },
  gapLimit: 2e-3,
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage } = h;
    h.surfaces[s.fluid] ||= createSurface(stage, FLUID[s.fluid]);
    for (const [id, o] of Object.entries(h.surfaces)) if (id !== s.fluid) { o.box.hide(); o.show(false); }
    const surface = h.surfaces[s.fluid];
    surface.show(true);
    surface.face(ctx);
    const P = pathOf(s);
    const now = ctx.blind ? along(P.list, 'q', 0) : onPath(s);
    if (h.key !== P.key) {
      h.key = P.key;
      h.points = P.list.map(surface.seen);
    }
    h.u = now.i;
    h.trace.draw(h.points, now.i);
    const { dot } = h.trace;
    stage.say(h.live, now.x > 0 && now.x < 1 ? `${celsius(now.T)}, x = ${now.x.toFixed(2)}` : `${celsius(now.T)}, ${pressure(now.p)}`);
    h.live.position.copy(dot.position);
    h.live.position.addScaledVector(ctx.camera.up.clone().setFromMatrixColumn(ctx.camera.matrixWorld, 1), 0.5);
    stage.show(h.live, dot.visible);
    lean(h.live, ctx, ctx.free);
    h.vessel.draw(surface.fl, now, P.vMax, s.path === 'isochore', now.x === undefined ? 0 : surface.fl.sat(Math.min(now.T, surface.fl.Tc)).f.v);
    const volume = document.getElementById('phase-volume');
    if (volume) {
      stage.say({ element: volume }, litres(now.v));
      stage.say({ element: document.getElementById('phase-scale') }, `1 kg, to scale: full height ${litres(P.vMax)}`);
    }
    return [];
  },
  law: (s) => (s.path === 'isobar' ? [String.raw`q=\Delta h\quad(P\ \text{fixed})`, String.raw`h=h_f+x\,h_{fg}`]
    : s.path === 'isochore' ? [String.raw`q=\Delta u\quad(v\ \text{fixed})`, String.raw`x=\dfrac{v-v_f}{v_g-v_f}`]
      : [String.raw`T\ \text{fixed}`, String.raw`x=\dfrac{v-v_f}{v_g-v_f}`]),
  liveRows(s, c) {
    const [text, color] = NAME[c.phase];
    return term('state', text, color) + term('temperature T', celsius(c.T)) + term('pressure P', pressure(c.p)) + term('volume v', `${num(c.v)} m³/kg`)
      + term('quality x', c.x === null ? '–' : c.x.toFixed(3)) + term('enthalpy h', `${kilo(c.h)} kJ/kg`) + (c.q === null ? '' : total('heat added q', `${kilo(c.q)} kJ/kg`));
  },
  coach(s) {
    const { first, last, list, end } = pathOf(s);
    const fl = FLUID[s.fluid];
    if (s.path === 'isobar') {
      if (!first) return { title: 'No boiling at all', body: `Above ${pressure(fl.pc)} the path goes round the end of the dome. Dense water thins into steam with no surface between them, and the temperature never stops rising. Supercritical power stations heat water this way.` };
      return { title: `Boiling holds at ${celsius(first.T)}`, body: `The heater never changes. On the flat part all of its heat turns liquid into vapour, ${kilo(last.q - first.q)} kJ for each kilogram, and none raises the temperature. Each litre of boiling liquid becomes ${num(last.v / first.v)} litres of vapour. Higher pressure boils hotter, with less heat and less swelling.` };
    }
    if (s.path === 'isotherm') {
      if (!first) return { title: 'No plateau', body: `At ${celsius(s.T)} the fluid is hotter than its critical temperature. Squeezing it makes it denser and denser, and it never splits into liquid and vapour.` };
      return { title: `It condenses at ${pressure(first.p)}`, body: 'Push the piston in and the pressure rises until the vapour is saturated. Then the pressure holds while vapour turns to liquid. Once the last vapour has gone, the liquid hardly gives way at all.' };
    }
    if (!last) return { title: 'One phase only', body: 'This tank never holds liquid and vapour together over this range.' };
    if (last.x > 0.5) return { title: `Dry at ${celsius(last.T)}`, body: 'The tank cannot grow, so boiling raises the pressure, and the pressure raises the boiling point. The state climbs along the dome until the last drop is gone. After that the pressure rises far more slowly.' };
    if (last === end) return { title: 'Still two phases', body: 'Liquid and vapour share the tank over the whole range, so the pressure is the boiling pressure for the temperature.' };
    const k = list.indexOf(last);
    const [a, b] = [list[Math.min(k + 1, list.length - 2)], list[Math.min(k + 4, list.length - 1)]];
    return { title: `Full of liquid at ${celsius(last.T)}`, body: `Warm liquid swells. This tank started with enough to squeeze out the last of its vapour. From there each degree adds about ${pressure((b.p - a.p) / (b.T - a.T))}. That is why closed tanks and heating systems have relief valves.` };
  },
});
