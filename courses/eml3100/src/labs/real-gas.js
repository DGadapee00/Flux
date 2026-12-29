/**
 * Shows when a gas may be treated as ideal. Z = Pv/(RT) is a height over reduced pressure and reduced
 * temperature, and the ideal gas is the level plane at Z = 1.
 *
 * The sheet is the generalized chart (Lee and Kesler's simple fluid), the same one for every gas. The
 * dot is the gas's own published equation, so the two differ a little. verify() finds the pressure
 * again as −(∂a/∂v)_T, from energy and entropy, for steam and R-134a. Air has no energies in the
 * library, so its pressure comes back from its volume, and the property tests hold it to another program.
 */
import { AIR_REAL, R134A, WATER, along } from '@flux/subjects/thermo/fluids.js';
import { boilingPr, chartZ } from '@flux/subjects/thermo/lee-kesler.js';
import { CSS, M, THREE, createStage, fatSegments, grip, updateFatLine, fatLine } from '@flux/shells/scene/stage.js';
import { createBox, createSheet, createTrace } from '@flux/shells/scene/box.js';
import { defineScene, term, total } from '../scene/lab.js';
import { celsius, num, pressure } from '../scene/units.js';

const { abs, log10, max, min } = Math;
const C0 = 273.15;
const WATCH = 11;
const GAS = { air: AIR_REAL, water: WATER, r134a: R134A };
const NAMES = { air: 'air', water: 'steam', r134a: 'R-134a' };

const scenarios = [
  { id: 'cylinder', short: 'Diving cylinder', name: 'Air pumped into a diving cylinder at 20 °C', gas: 'air', path: 'fill', T: C0 + 20, p: 20e6, from: 1e5, to: 30e6 },
  { id: 'boiler', short: 'Boiler steam', name: 'Steam at 10 MPa cooled to its boiling point', gas: 'water', path: 'cool', p: 10e6, T: C0 + 400, hot: C0 + 600 },
  { id: 'thin', short: 'Thin steam', name: 'Steam at 10 kPa cooled to its boiling point', gas: 'water', path: 'cool', p: 10e3, T: C0 + 100, hot: C0 + 600 },
  { id: 'r134a', short: 'Refrigerant', name: 'R-134a vapour compressed at 50 °C', gas: 'r134a', path: 'fill', T: C0 + 50, p: 1e6, from: 2e4, to: 20e6 },
];
const KEY = { fill: 'p', cool: 'T' };
const N = 200;
/** The vapour at T and p, up to the boiling line and no further. */
const vapour = (fl, T, p) => fl.tp(T, p, 'g');
const kept = { key: '' };
function pathOf(s) {
  const fl = GAS[s.gas];
  const key = [s.gas, s.path, s.path === 'fill' ? s.T : s.p].join();
  if (key === kept.key) return kept.list;
  const boil = fl.psat && T_below(s, fl);
  const span = Array.from({ length: N + 1 }, (_, i) => i / N);
  const rows = s.path === 'fill'
    ? span.map((f) => { const to = boil ? min(s.to, fl.psat(s.T)) : s.to; return [s.T, s.from * (to / s.from) ** f]; })
    : span.map((f) => { const end = s.p < fl.pc ? fl.tsat(s.p) : fl.Tc; return [s.hot + f * (end - s.hot), s.p]; });
  Object.assign(kept, { key, list: rows.map(([T, p], i) => ({ T, p, v: vapour(fl, T, p).v, u: 0, h: 0, s: 0, q: i / N })) });
  return kept.list;
}
const T_below = (s, fl) => s.T < fl.Tc;

// The chart: log reduced pressure along X, Z up, reduced temperature away from the viewer.
const PR = [4e-4, 10];
const TR = [0.8, 2.6];
const AT = { x: [-4.6, 4.6], y: [-2.6, 2.6], z: [3.2, -3.2] };
const X = (p) => AT.x[0] + (log10(p / PR[0]) / log10(PR[1] / PR[0])) * 9.2;
const Y = (z) => AT.y[0] + (z / 1.4) * 5.2;
const Z = (t) => AT.z[0] - ((t - TR[0]) / (TR[1] - TR[0])) * 6.4;
const LEVELS = [0.01, 0.05, 0.1, 0.3];
const WHITE = new THREE.Color(0xb9b5b0);
const TEAL = new THREE.Color(M.teal);
const RED = new THREE.Color(M.red);
const shade = new THREE.Color();
/** White where a gas is ideal, teal where it takes less room, red where it takes more. */
const tint = (z) => shade.copy(WHITE).lerp(z < 1 ? TEAL : RED, min(1, abs(z - 1) ** 0.55 * 1.35));

function build(ctx) {
  const stage = createStage(ctx);
  const temps = [...Array.from({ length: 21 }, (_, i) => 0.8 + i * 0.01), ...Array.from({ length: 20 }, (_, i) => 1.01 + i * 0.01), ...Array.from({ length: 28 }, (_, i) => 1.25 + i * 0.05)].map((t) => min(t, TR[1]));
  const [NA, NB] = [44, 26];
  // Below the critical temperature the chart falls off a cliff where the gas condenses. Each row splits there.
  const rows = temps.map((t) => {
    const cut = min(PR[1] * 0.6, t < 1 ? boilingPr(t) : t ** 5.5);
    return [
      ...Array.from({ length: NA + 1 }, (_, i) => { const p = PR[0] * (cut / PR[0]) ** (1 - (1 - i / NA) ** 1.8); return [p, chartZ(t, p, 'g')]; }),
      ...Array.from({ length: NB + 1 }, (_, i) => { const p = cut * (PR[1] / cut) ** (i / NB); return [p, chartZ(t, p, 'f')]; }),
    ].map(([p, z]) => ({ p, z, t }));
  });
  const at = (r) => [X(r.p), Y(r.z), Z(r.t)];
  const sheet = createSheet(stage, rows.map((row) => row.map(at)), (i, j) => tint(rows[i][j].z), { opacity: 0.5 });

  // Isotherms, as the printed chart has them.
  const iso = [];
  const isoTags = [];
  for (const t of [0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.5, 2, 2.5]) {
    const row = rows.reduce((a, r) => (abs(r[0].t - t) < abs(a[0].t - t) ? r : a));
    for (let j = 0; j + 1 < row.length; j++) iso.push(...at(row[j]), ...at(row[j + 1]));
    const r = row.filter((q) => (t < 1 ? q.p < boilingPr(t) * 1.001 : q.p <= 1.3 * t ** 1.5)).at(t < 1 ? -9 : -1);
    if (t !== 1.3 && t !== 2.5) isoTags.push(stage.tag(t === 1 ? 'Tᵣ = 1' : String(t), { cls: 'tick', rank: 2, x: X(r.p) - 0.1, y: Y(r.z) - 0.2, z: Z(t) }));
  }
  const isoLines = stage.add(fatSegments(iso, { color: M.white, width: 1.2, opacity: 0.35 }));

  // Level lines of the error, for the map.
  const map = [];
  for (const L of LEVELS) for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[0].length; j++) {
    const c = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]];
    const cut = [];
    for (let k = 0; k < 4; k++) {
      const [a, b] = [c[k], c[(k + 1) % 4]];
      const [f, g] = [abs(a.z - 1) - L, abs(b.z - 1) - L];
      if (f > 0 !== g > 0 && abs(a.z - b.z) < 0.25) { const w = f / (f - g); const [A, B] = [at(a), at(b)]; cut.push(A.map((u, n) => u + w * (B[n] - u))); }
    }
    for (let k = 0; k + 1 < cut.length; k += 2) map.push(...cut[k], ...cut[k + 1]);
  }
  const mapLines = stage.add(fatSegments(map, { color: M.white, width: 1.6, opacity: 0.7 }));
  const mapTags = LEVELS.slice(0, 3).map((L, i) => {
    const row = rows.reduce((a, r) => (abs(r[0].t - [1.65, 1.45, 1.25][i]) < abs(a[0].t - [1.65, 1.45, 1.25][i]) ? r : a));
    const r = row.find((q) => abs(q.z - 1) >= L);
    return stage.tag(`${L * 100}% off`, { cls: 'part', rank: 4, x: X(r.p), y: Y(r.z), z: Z(r.t) });
  });

  const plane = [];
  for (const t of [0.8, 1, 1.5, 2, 2.5]) plane.push(X(PR[0]), Y(1), Z(t), X(PR[1]), Y(1), Z(t));
  for (const p of [0.001, 0.01, 0.1, 1, 10]) plane.push(X(p), Y(1), Z(TR[0]), X(p), Y(1), Z(TR[1]));
  const level = stage.add(fatSegments(plane, { color: M.gold, width: 1.3, opacity: 0.5 }));
  const box = createBox(stage, AT, {
    x: { name: 'P / P critical', ticks: [0.001, 0.01, 0.1, 1, 10].map((p) => [X(p), String(p)]) },
    y: { name: 'Z', ticks: [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2].map((z) => [Y(z), String(z)]) },
    z: { name: 'T / T critical', ticks: [1, 1.5, 2, 2.5].map((t) => [Z(t), String(t)]) },
  });
  const trace = createTrace(stage);
  return {
    stage, box, sheet, isoLines, isoTags, mapLines, mapTags, level, trace,
    grip: grip(trace.dot, 0.55),
    drop: stage.add(fatLine([0, 0, 0, 0, 0, 0], { color: M.yellow, width: 2, opacity: 0.8 }), true),
    ideal: stage.tag('ideal gas, Z = 1', { cls: 'part', color: CSS.gold, rank: 5, x: X(0.0025), y: Y(1) + 0.45, z: Z(TR[1]) }),
    cliff: stage.tag('it condenses here', { cls: 'part', color: CSS.blue, rank: 3, x: X(1.6), y: Y(0.3), z: Z(0.88) }),
    live: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 9, answer: true }),
    points: [], u: 0,
  };
}
const off = (z) => { const e = 100 * (1 - z); return abs(e) < 0.095 ? 'within 0.1%' : `${num(abs(e), 2)}% ${e > 0 ? 'smaller' : 'larger'}`; };

export default defineScene({
  id: 'real-gas', exam: 'u1', title: 'How ideal is it?', hint: 'Drag the yellow dot along its path.', scenarios, gapLimit: 1e-4,
  scene: {
    views: {
      space: { label: '3D', dir: [0.5, 0.42, 0.85], at: [-0.35, -0.3, 0], w: 6.9, h: 5.7 },
      chart: { label: 'Z chart', flat: true, dir: [0, 0, 1], at: [-0.3, -0.15, 0], w: 5.6, h: 3.7 },
      map: { label: 'Error map', flat: true, dir: [0, 1, 0.001], at: [-0.35, 0, 0.3], w: 5.7, h: 4.1 },
    },
    hand: {
      parts: (h) => [{ grip: h.grip, track: () => ({ points: h.points, i: h.u }) }],
      down(s) { Object.assign(s.run, { playing: false, stopAt: null, touched: true }); },
      move(s, h, i) {
        const r = pathOf(s)[i];
        s[KEY[s.path]] = r[KEY[s.path]];
        s.t = WATCH * r.q;
      },
    },
  },
  sliders: [
    ['tc', 'Temperature (°C)', (s) => (s.gas === 'air' ? [-60, 60, 1] : [-10, 130, 1])],
    ['lgp', 'Pressure (kPa)', [4, 7.3, 0.005], '', 1e-3],
  ],
  hidden: (s, key) => key !== (s.path === 'fill' ? 'tc' : 'lgp'),
  get: (s, key) => (key === 'tc' ? s.T - C0 : log10(s.p)),
  set(s, key, value) {
    if (key === 'tc') s.T = C0 + value;
    else s.p = 10 ** value;
    this.seek(s);
  },
  note: 'Drag the yellow dot along its path. The sheet is one chart for every gas. The dot is this gas from its own tables.',
  pace(s) {
    s.run.speed = 1;
    s.t = WATCH * along(pathOf(s), KEY[s.path], s[KEY[s.path]]).q;
  },
  seek(s) { s[KEY[s.path]] = along(pathOf(s), 'q', s.t / WATCH)[KEY[s.path]]; },
  tick(dt, s) {
    if (!s.run.playing) return false;
    s.t += dt * s.run.rate;
    const stop = min(WATCH, s.run.stopAt ?? WATCH);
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
  sweep(s) {
    const list = pathOf(s);
    const key = KEY[s.path];
    const [a, b] = [list[0][key], list.at(-1)[key]].sort((m, n) => m - n);
    return { key, lo: a, hi: b * (1 - 1e-9), log: key === 'p' };
  },
  compute(s) {
    const fl = GAS[s.gas];
    const { v } = vapour(fl, s.T, s.p);
    const [Tr, Pr] = [s.T / fl.Tc, s.p / fl.pc];
    const ideal = (fl.R * s.T) / s.p;
    return { T: s.T, p: s.p, v, ideal, Z: v / ideal, Tr, Pr, chart: chartZ(Tr, Pr, 'g'), off: abs(1 - v / ideal) };
  },
  verify(s, c) {
    const fl = GAS[s.gas];
    if (fl.pOf) return abs(fl.pOf(c.T, c.v) / c.p - 1);
    const d = 2e-5;
    // On the boiling line the lighter side is vapour and the denser side a mixture, so step to the lighter side only.
    const a = [0, 1, 2].map((k) => { const r = fl.tv1(c.T, c.v * (1 + k * d)); return r.u - c.T * r.s; });
    return abs((3 * a[0] - 4 * a[1] + a[2]) / (2 * d * c.v) / c.p - 1);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage } = h;
    const f = h.box.face(ctx);
    if (!f.flat) h.box.names.z.position.addScaledVector(f.right, 0.95); // clear of its own axis
    const fl = GAS[s.gas];
    const list = pathOf(s);
    if (h.key !== kept.key) {
      h.key = kept.key;
      h.points = list.map((r) => [X(max(PR[0], r.p / fl.pc)), Y((r.p * r.v) / (fl.R * r.T)), Z(max(TR[0], min(TR[1], r.T / fl.Tc)))]);
    }
    const now = ctx.blind ? list[0] : along(list, KEY[s.path], s[KEY[s.path]]);
    h.u = now.q * N;
    h.trace.draw(h.points, h.u);
    const { dot } = h.trace;
    const z = (now.p * now.v) / (fl.R * now.T);
    updateFatLine(h.drop, [...dot.position.toArray(), dot.position.x, Y(1), dot.position.z]);
    h.drop.visible = !f.above;
    h.sheet.material.opacity = f.above ? 0.75 : f.flat ? 0.14 : 0.5;
    h.isoLines.material.opacity = f.front ? 0.6 : f.above ? 0.1 : 0.32;
    h.mapLines.visible = f.above;
    for (const o of h.mapTags) stage.show(o, f.above);
    for (const o of h.isoTags) stage.show(o, f.front);
    stage.show(h.cliff, !f.above);
    stage.show(h.ideal, !f.above && !f.end);
    stage.say(h.live, `Z = ${z.toFixed(z > 0.9995 && z < 1.0005 ? 4 : 3)}`);
    h.live.position.copy(dot.position);
    if (f.above) h.live.position.z -= 0.45;
    else h.live.position.y += z >= 1 ? 0.45 : -0.5;
    return [];
  },
  law: () => [String.raw`Z=\dfrac{Pv}{RT}=\dfrac{v}{v_\text{ideal}}`, String.raw`P_R=\dfrac{P}{P_c},\quad T_R=\dfrac{T}{T_c}`],
  liveRows: (s, c) => term(`P of the ${NAMES[s.gas]}`, pressure(c.p)) + term('T', celsius(c.T)) + term('P / P critical', num(c.Pr)) + term('T / T critical', num(c.Tr))
    + term('ideal volume RT/P', `${num(c.ideal, 4)} m³/kg`, CSS.gold) + term('true volume v', `${num(c.v, 4)} m³/kg`, CSS.yellow) + term('Z from the chart', c.chart.toFixed(3)) + total('Z from its own tables', c.Z.toFixed(3)) + term('true volume is', off(c.Z)),
  coach(s, c) {
    if (c.Pr < 0.01) return { title: 'Thin gas is ideal', body: `At ${pressure(c.p)} the pressure is far below critical, so the molecules hardly meet. Even steam about to condense follows Pv = RT here. What matters is the pressure against the critical pressure, not which gas it is.` };
    if (c.Tr > 2 && c.Pr > 1) return { title: c.Z > 1 ? 'Too crowded to squeeze' : 'Two effects that nearly cancel', body: `Air at ${celsius(c.T)} is far above its critical temperature. Attraction pulls Z a little below 1 at first. At high pressure the molecules' own size wins and Z climbs past 1, so a full cylinder holds less air than PV = mRT promises.` };
    if (c.Tr < 1.02) return { title: 'Close to condensing', body: `This vapour is colder than its critical temperature or near it. Attraction pulls the molecules together, so the true volume is ${off(c.Z)} than RT/P. Use the tables here.` };
    return { title: 'Attraction pulls it in', body: `The nearer the state is to the critical point, the more the molecules pull on each other. The true volume is ${off(c.Z)} than the ideal gas law gives.` };
  },
});
