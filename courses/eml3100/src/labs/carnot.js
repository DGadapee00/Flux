/**
 * Shows one kilogram of air going round the Carnot cycle on its own surface, P = RT/v, and driving a
 * piston. Volume runs on a logarithmic scale and temperature starts at absolute zero. On an isotherm
 * q = RT ln(v₂/v₁), so seen from above each heat is an area that reaches down to 0 K, and the area
 * inside the loop is the net work. The two isotherms have the same length there, which leaves the two
 * temperatures as the only thing the efficiency can depend on.
 *
 * Air is the NASA polynomials, so c_p varies along the two insulated strokes. verify() integrates
 * P dv round the loop. West Thurrock and Larderello are the temperatures in Wikipedia's
 * "Endoreversible thermodynamics", read 22 December 2026. The freezer's are chosen.
 */
import { carnotEfficiency, carnotWorkIntegral, copHeatPump, copRefrigerator, fromC, gas, idealGasCarnot, toC } from '@flux/subjects/thermo';
import { createBox, createSheet } from '@flux/shells/scene/box.js';
import { Arrow, CSS, M, THREE, createStage, fatSegments, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';
import { warmth } from '../scene/heat.js';
import { defineScene, term, total } from '../scene/lab.js';
import { num } from '../scene/units.js';

const { PI, abs, exp, log, max, min } = Math;
const lg = Math.log10;
const AIR = gas('air');
/** Seconds of watching for the four strokes. */
const STROKES = [4, 3, 4, 3];
const ROUND = STROKES.reduce((a, b) => a + b);

const scenarios = [
  { id: 'engine', short: 'Power station', name: 'Between a boiler at 565 °C and a river at 25 °C', mode: 'engine', TH: fromC(565), TL: fromC(25), v1: 0.2, v2: 0.4, m: 1 },
  { id: 'geothermal', short: 'Geothermal', name: 'Between a steam field at 250 °C and 80 °C', mode: 'engine', TH: fromC(250), TL: fromC(80), v1: 0.2, v2: 0.6, m: 1 },
  { id: 'fridge', short: 'Freezer', name: 'Run backwards: a freezer in a kitchen', mode: 'fridge', TH: fromC(22), TL: fromC(-18), v1: 0.2, v2: 0.8, m: 1 },
];

const LIM = { T: [0, 1000], v: [0.1, 100], P: [500, 5e6], TL: [215, 400], TH: 980 };
const AT = { x: [-4.2, 4.2], y: [-1.8, 2.9], z: [2.6, -2.6] };
const LOW = { y: -3.35, z: 4.15, x: -2.7, long: 5.2 };
const R = 0.42;
const span = (k, f) => AT[k][0] + f * (AT[k][1] - AT[k][0]);
const X = (v) => span('x', lg(v / LIM.v[0]) / lg(LIM.v[1] / LIM.v[0]));
const Y = (p) => span('y', lg(p / LIM.P[0]) / lg(LIM.P[1] / LIM.P[0]));
const Z = (T) => span('z', T / LIM.T[1]);
const place = (r) => [X(r.v), Y(r.p) + 0.02, Z(r.T)];
const back = (k, u, [a, b]) => a * (b / a) ** ((u - AT[k][0]) / (AT[k][1] - AT[k][0]));

/** The settings, held inside the range of the air data. */
function held(s) {
  const TL = min(max(s.TL, LIM.TL[0]), LIM.TL[1]);
  const TH = min(max(s.TH, TL + 8), LIM.TH);
  const v1 = max(0.02, s.v1);
  return { TL, TH, v1, v2: max(s.v2, v1 * 1.05) };
}
const loopOf = (s) => ({ ...held(s), ...idealGasCarnot(AIR, held(s)) });

/** The state a share f of the way along stroke k, going round as an engine does. */
function onStroke(L, k, f) {
  if (k === 0 || k === 2) {
    const [T, a, b] = k ? [L.TL, L.v3, L.v4] : [L.TH, L.v1, L.v2];
    const v = a * (b / a) ** f;
    return { T, v, p: (AIR.R * T) / v };
  }
  const T = k === 1 ? L.TH + f * (L.TL - L.TH) : L.TL + f * (L.TH - L.TL);
  const [T0, p0] = k === 1 ? [L.TH, L.p2] : [L.TL, L.p4];
  const p = p0 * exp((AIR.s0(T) - AIR.s0(T0)) / AIR.R);
  return { T, p, v: (AIR.R * T) / p };
}
/** Which stroke the clock is on. A refrigerator goes round the other way. */
function strokeAt(s) {
  let t = ((s.t || 0) % ROUND + ROUND) % ROUND;
  if (s.mode === 'fridge') t = ROUND - t;
  let k = 0;
  while (k < 3 && t > STROKES[k]) t -= STROKES[k++];
  return { k, f: min(1, t / STROKES[k]) };
}

const N = 44;
/** The settings a hand or a slider may leave behind. */
function keep(s) {
  Object.assign(s, held(s));
  // The far corner stays in the picture.
  const { v3 } = idealGasCarnot(AIR, s);
  if (v3 > 0.95 * LIM.v[1]) s.v2 *= (0.95 * LIM.v[1]) / v3;
  s.v2 = max(s.v2, s.v1 * 1.2);
}

function build(ctx) {
  const stage = createStage(ctx);
  const rows = Array.from({ length: 21 }, (_, i) => 200 + 40 * i).map((T) => Array.from({ length: 49 }, (_, j) => { const v = LIM.v[0] * (LIM.v[1] / LIM.v[0]) ** (j / 48); return place({ T, v, p: (AIR.R * T) / v }); }));
  const sheet = createSheet(stage, rows, (i) => new THREE.Color(M.blue).lerp(new THREE.Color(M.gold), i / 20), { opacity: 0.3 });
  const lines = stage.add(fatSegments(rows.filter((_, i) => i % 5 === 0).flatMap((row) => row.slice(1).flatMap((q, j) => [...row[j], ...q])), { color: M.white, width: 1.1, opacity: 0.3 }));
  const box = createBox(stage, AT, {
    x: { name: 'v', unit: 'm³/kg', ticks: [0.1, 1, 10, 100].map((v) => [X(v), String(v)]) },
    y: { name: 'P', ticks: [[1e3, '1 kPa'], [1e4, '10 kPa'], [1e5, '100 kPa'], [1e6, '1 MPa']].map(([p, t]) => [Y(p), t]) },
    z: { name: 'T', unit: 'K', ticks: [0, 200, 400, 600, 800, 1000].map((T) => [Z(T), String(T)]) },
  });
  const solid = (geometry, material, answer = false) => stage.add(new THREE.Mesh(geometry, material), answer);
  const lying = (r, open = false) => new THREE.CylinderGeometry(r, r, 1, 48, 1, open).rotateZ(PI / 2).translate(0.5, 0, 0);
  /** A flat patch on the floor, given as pairs of points along its two long sides. */
  const patch = (color, opacity) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((2 * N + 2) * 6), 3));
    g.setIndex(Array.from({ length: 2 * N + 1 }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
    const o = solid(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }), true);
    o.frustumCulled = false;
    return o;
  };
  const over = (o) => { Object.assign(o.line, { renderOrder: 6 }).material.depthTest = false; return o; };
  const bead = (color, r) => { const o = stage.bead(r, color, false); o.renderOrder = 7; Object.assign(o.material, { depthTest: false, transparent: true }); return o; };
  const wall = solid(new THREE.CylinderGeometry(R + 0.07, R + 0.07, 0.16, 48).rotateZ(PI / 2), iron());
  const glass = solid(lying(R, true), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false }));
  glass.renderOrder = 3;
  glass.scale.x = LOW.long + 0.3;
  const stop = solid(new THREE.TorusGeometry(R + 0.02, 0.035, 10, 48).rotateY(PI / 2), steel());
  const hot = bead(M.red, 0.12);
  const cold = bead(M.blue, 0.12);
  const wide = bead(0xf2ede8, 0.1);
  const arrow = (color) => stage.add(new Arrow(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, color, undefined, undefined, 0.05), true);
  for (const o of [wall, glass]) o.position.set(LOW.x, LOW.y, LOW.z);
  stop.position.set(LOW.x + LOW.long + 0.3, LOW.y, LOW.z);
  return {
    stage, box, sheet, lines, wall, hot, cold, wide,
    contents: solid(lying(R - 0.03), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.45, roughness: 0.6, depthWrite: false })),
    disc: solid(new THREE.CylinderGeometry(R - 0.02, R - 0.02, 0.2, 48).rotateZ(PI / 2), steel()),
    rod: solid(lying(0.075), steel()),
    loop: over(stage.strand(4 * N + 1, () => 1, { width: 4.2, answer: false })),
    dot: bead(M.yellow, 0.14),
    taken: patch(M.red, 0.2), given: patch(M.blue, 0.32), net: patch(M.teal, 0.42),
    edges: stage.add(fatSegments(new Array(4 * 6).fill(0), { color: M.white, width: 1.4, opacity: 0.5 }), true),
    heat: arrow(M.red), work: arrow(M.teal),
    grips: { hot: grip(hot, 0.5), cold: grip(cold, 0.5), wide: grip(wide, 0.45) },
    tags: {
      hot: stage.tag('', { cls: 'part', color: CSS.red, rank: 9, given: true }),
      cold: stage.tag('', { cls: 'part', color: CSS.blue, rank: 9, given: true }),
      net: stage.tag('', { cls: 'part', color: CSS.teal, rank: 7, answer: true }),
      qH: stage.tag('', { cls: 'part', color: CSS.red, rank: 6, answer: true }),
      qL: stage.tag('', { cls: 'part', color: CSS.blue, rank: 6, answer: true }),
      heat: stage.tag('', { cls: 'part', rank: 7 }),
      work: stage.tag('', { cls: 'part', color: CSS.teal, rank: 6 }),
      hint: stage.tag('Drag a temperature', { cls: 'hint', rank: 8 }),
    },
    offered: true,
  };
}
const deg = (T) => `${String(Number(toC(T).toFixed(1))).replace('-', '−')} °C`;
const perKg = (J) => `${num(J / 1e3)} kJ/kg`;

export default defineScene({
  id: 'carnot', exam: 'u4', title: 'Carnot engine', hint: 'Drag the red or the blue dot.', gapLimit: 2e-4, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.46, 0.5, 0.78], at: [0, -0.75, 0.6], w: 6.3, h: 5.5 },
      tv: { label: 'T–v', flat: true, dir: [0, 1, 0.001], at: [-0.2, 0, 1], w: 5.6, h: 4.3 },
      pv: { label: 'P–v', flat: true, dir: [0, 0, 1], at: [-0.25, -0.4, 0], w: 5.6, h: 4.15 },
    },
    hand: {
      // Seen from the front the temperature axis is end on, so there a temperature is dragged by its pressure.
      parts: (h) => [{ grip: h.grips.wide, axis: 'x', part: 'v2' }, { grip: h.grips.hot, axis: h.front ? 'y' : 'z', part: 'TH' }, { grip: h.grips.cold, axis: h.front ? 'y' : 'z', part: 'TL' }],
      down(s, h) { h.offered = false; s.run.touched = true; },
      move(s, h, u, { part }) {
        if (part === 'v2') s.v2 = max(s.v1 * 1.2, back('x', u, LIM.v));
        else {
          const T = h.front ? (back('y', u, LIM.P) * h.mid[part]) / AIR.R : ((u - AT.z[0]) / (AT.z[1] - AT.z[0])) * LIM.T[1];
          s[part] = part === 'TH' ? min(LIM.TH, max(s.TL + 10, T)) : max(LIM.TL[0], min(LIM.TL[1], s.TH - 10, T));
        }
        keep(s);
      },
    },
  },
  sliders: [
    ['TH', 'Hot side (°C)', [0, 700, 1], CSS.red],
    ['TL', 'Cold side (°C)', [-55, 120, 1], CSS.blue],
    ['ratio', 'Expansion while hot, v₂/v₁', [1.2, 8, 0.1]],
  ],
  get: (s, key) => (key === 'ratio' ? Number((s.v2 / s.v1).toFixed(3)) : Number(toC(s[key]).toFixed(2))),
  set(s, key, value) {
    if (key === 'ratio') s.v2 = s.v1 * value;
    else s[key] = fromC(value);
    if (key === 'TL') s.TL = min(s.TL, s.TH - 10);
    keep(s);
  },
  note: 'Drag a temperature, or the white corner. Both volume and pressure run on logarithmic scales.',
  pace(s) { s.t = 1.6; },
  tick(dt, s) {
    s.run.stopAt = null;
    s.run.rate = min(1, s.run.rate);
    if (!s.run.playing) return false;
    s.t += dt * s.run.rate;
    return true;
  },
  sweep: (s) => (s.mode === 'fridge' ? { key: 'TH', lo: s.TL + 12, hi: s.TL + 90 } : { key: 'TH', lo: s.TL + 40, hi: 970 }),
  compute(s) {
    const L = loopOf(s);
    const m = min(max(s.m || 1, 0.01), 50);
    return {
      TH: L.TH, TL: L.TL, ratio: L.v2 / L.v1, eta: carnotEfficiency(L.TL, L.TH), copR: copRefrigerator(L.TL, L.TH), copHP: copHeatPump(L.TL, L.TH),
      etaC: 1 - toC(L.TL) / (toC(L.TH) || NaN) || 0, qH: m * L.qH, qL: m * L.qL, wNet: m * L.wNet, v3: L.v3, v4: L.v4, p1: L.p1, p2: L.p2, p3: L.p3, p4: L.p4,
    };
  },
  verify(s, c) {
    const m = s.m || 1;
    const { wNet } = carnotWorkIntegral(AIR, held(s), 32);
    // And Clausius: heat over temperature adds up to nothing round a reversible loop.
    return max(abs((m * wNet) / c.wNet - 1), abs(c.qH / c.TH / (c.qL / c.TL) - 1), abs(wNet / (c.qH / m) / c.eta - 1));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const L = loopOf(s);
    const view = h.box.face(ctx);
    h.front = view.front;
    const above = view.above;
    h.sheet.material.opacity = view.flat ? 0.1 : 0.3;
    h.lines.material.opacity = above ? 0 : 0.3;
    const at = (k, f) => place(onStroke(L, k, f));
    h.loop.draw((i) => (i === 4 * N ? at(0, 0) : at(Math.floor(i / N), (i % N) / N)));
    const { k, f } = strokeAt(s);
    const now = onStroke(L, k, f);
    h.dot.position.set(...place(now));
    const [midH, midL] = [onStroke(L, 0, 0.5), onStroke(L, 2, 0.5)];
    h.mid = { TH: midH.v, TL: midL.v };
    h.hot.position.set(...place(midH));
    h.cold.position.set(...place(midL));
    h.wide.position.set(...at(0, 1));

    // The floor: each heat reaches from its isotherm down to 0 K, and the loop holds the net work.
    const lay = (o, pairs) => {
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count / 2; i++) { const [a, b] = pairs(i / (p.count / 2 - 1)); p.setXYZ(2 * i, a[0], AT.y[0] + 0.02, a[1]); p.setXYZ(2 * i + 1, b[0], AT.y[0] + 0.02, b[1]); }
      p.needsUpdate = true;
    };
    const across = (a, b, T) => (q) => { const x = X(a) + q * (X(b) - X(a)); return [[x, Z(0)], [x, Z(T)]]; };
    lay(h.taken, across(L.v1, L.v2, L.TH));
    lay(h.given, across(L.v4, L.v3, L.TL));
    // At each temperature the loop runs from the stroke 4→1 to the stroke 2→3.
    lay(h.net, (q) => { const T = L.TL + q * (L.TH - L.TL); return [[X(onStroke(L, 3, q).v), Z(T)], [X(onStroke(L, 1, 1 - q).v), Z(T)]]; });
    const y = AT.y[0] + 0.03;
    setFatSegments(h.edges, [[L.v1, L.TH], [L.v2, L.TH], [L.v3, L.TL], [L.v4, L.TL]].flatMap(([v, T]) => [X(v), y, Z(0), X(v), y, Z(T)]));

    // The cylinder, with its volume to scale.
    const x = LOW.x + 0.1 + (LOW.long * now.v) / L.v3;
    h.contents.position.set(LOW.x, LOW.y, LOW.z);
    h.contents.scale.x = max(0.02, x - LOW.x);
    h.contents.material.color.copy(warmth((now.T - 230) / 700));
    h.disc.position.set(x + 0.1, LOW.y, LOW.z);
    h.rod.position.set(x + 0.2, LOW.y, LOW.z);
    h.rod.scale.x = 1.1;
    const engine = s.mode !== 'fridge';
    const touching = k === 0 ? 'hot' : k === 2 ? 'cold' : '';
    h.wall.material.color.set(touching === 'hot' ? M.red : touching === 'cold' ? M.blue : 0x4b4a4c);
    const inward = touching === 'hot' ? engine : !engine;
    h.heat.visible = !!touching;
    h.heat.setColor(touching === 'hot' ? M.red : M.blue);
    h.heat.position.set(LOW.x - (inward ? 1.15 : 0.2), LOW.y, LOW.z);
    h.heat.setDirection(new THREE.Vector3(inward ? 1 : -1, 0, 0));
    h.heat.setLength(0.95);
    stage.say(tags.heat, touching ? `${touching === 'hot' ? perKg(L.qH) : perKg(L.qL)} ${inward ? 'in' : 'out'}` : 'insulated');
    if (ctx.blind) stage.say(tags.heat, touching ? `heat ${inward ? 'in' : 'out'}` : 'insulated');
    tags.heat.element.style.color = touching ? CSS[touching === 'hot' ? 'red' : 'blue'] : '';
    tags.heat.position.set(LOW.x - 0.45, LOW.y + (above ? 0 : 0.72), LOW.z + (above ? 0.8 : 0));
    const pushing = engine === (k < 2);
    h.work.position.set(pushing ? x + 1.35 : x + 2.2, LOW.y, LOW.z);
    h.work.setDirection(new THREE.Vector3(pushing ? 1 : -1, 0, 0));
    h.work.setLength(0.8);
    stage.say(tags.work, pushing ? 'gas pushes' : 'gas is pushed');
    tags.work.position.set(min(x + 1.7, 4), LOW.y + (above ? 0 : 0.62), LOW.z + (above ? 0.8 : 0));

    stage.say(tags.hot, `${deg(L.TH)} = ${num(L.TH)} K`);
    stage.say(tags.cold, `${deg(L.TL)} = ${num(L.TL)} K`);
    const [H, C] = [h.hot.position, h.cold.position];
    tags.hot.position.set(H.x + (above ? 0.5 : 1.15), H.y + (above ? 0 : 0.5), H.z - (above ? 0.42 : 0));
    tags.cold.position.set(above ? X(L.v3) + 1.35 : C.x + (view.front ? -0.4 : 1.1), C.y - (above ? 0 : 0.42), C.z + (above ? 0.05 : 0));
    stage.say(tags.net, `${engine ? 'net work out' : 'net work in'} ${perKg(L.wNet)}`);
    const heart = [(X(L.v2) + X(L.v4)) / 2, (Z(L.TH) + Z(L.TL)) / 2];
    tags.net.position.set(heart[0] + 2.1, 3, heart[1] - 0.1);
    // In 3D it stands on the floor, beside the area it names.
    if (!above && !view.front) tags.net.position.set(heart[0] + 1.75, AT.y[0], heart[1] + 0.35);
    if (view.front) tags.net.position.set((X(L.v2) + X(L.v4)) / 2 + 2, (Y(L.p2) + Y(L.p4)) / 2 + 0.3, 0);
    stage.say(tags.qH, `hot heat ${perKg(L.qH)}`);
    stage.say(tags.qL, `cold heat ${perKg(L.qL)}`);
    tags.qH.position.set((X(L.v1) + X(L.v2)) / 2, AT.y[0], Z(L.TL * 0.55));
    tags.qL.position.set((X(L.v4) + X(L.v3)) / 2, AT.y[0], Z(L.TL * 0.28));
    stage.show(tags.qH, above);
    stage.show(tags.qL, above);
    tags.hint.position.set(H.x + (above ? 2 : 1.2), H.y + (above ? 0 : 1), H.z);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law: (s) => [String.raw`q_H=RT_H\ln\frac{v_2}{v_1},\quad q_L=RT_L\ln\frac{v_2}{v_1}`, s.mode === 'fridge' ? String.raw`\mathrm{COP_R}=\dfrac{q_L}{w}=\dfrac{T_L}{T_H-T_L}` : String.raw`\eta=\dfrac{w}{q_H}=1-\dfrac{T_L}{T_H}`],
  liveRows(s, c) {
    const m = s.m || 1;
    const heats = term('heat at the hot side', perKg(c.qH / m), CSS.red) + term('heat at the cold side', perKg(c.qL / m), CSS.blue) + term('net work', perKg(c.wNet / m), CSS.teal);
    return s.mode === 'fridge' ? heats + term('COP as a heat pump', num(c.copHP)) + total('COP as a refrigerator', num(c.copR)) : heats + total('efficiency', `${num(100 * c.eta)}%`);
  },
  coach(s, c) {
    if (s.mode === 'fridge') return { title: 'A thin loop is a good refrigerator', body: `Run backwards, the gas picks up heat while cold and drops it while hot. The work is the loop, and here the loop is thin. So each kilojoule of work lifts ${num(c.copR)} kJ out of the cabinet. Warm the kitchen and the loop gets fatter.` };
    return { title: 'Why the limit is a ratio of temperatures', body: `Turn to T–v. The hot heat is the area from the top edge down to absolute zero, and the cold heat is the area under the bottom edge. Both edges are the same length, so the heats are in the ratio of the temperatures. ${num((100 * c.TL) / c.TH)}% has to leave. Stretch the loop with the white corner: more heat, more work, the same ${num(100 * c.eta)}%.` };
  },
});
