/**
 * Shows where the entropy of a heat loss is made. The top graph is the temperature through a wall. The one
 * below is the entropy that travels with the heat, Q over T. The heat is the same at every depth and the
 * temperature falls, so the entropy grows on the way. What it gains is the entropy generated. The wall itself
 * stands beside the graphs, cut open, and the graphs count the way through it in resistance.
 *
 * R-values are from the US DOE, for climate zone 4 except marine, from the 2021 IECC: an attic ceiling is
 * R-60, and a wood-frame wall is met by R-20 with R-5 outside it, by R-13 with R-10, or by R-20 outside.
 * https://www.energy.gov/cmei/buildings/articles/energy-efficient-home-improvement-credit-insulation-and-air-sealing
 * The temperatures and areas are chosen, and so is everything about the furnace.
 * verify() adds the entropy made in each of 400 thin slices.
 */
import { J_PER_BTU, K_PER_R, M_PER_FT } from '@flux/subjects/convert.js';
import { fromC, reservoirGeneration, toC } from '@flux/subjects/thermo';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock } from '@flux/shells/scene/clock.js';
import { CSS, M, THREE, createStage, fatLine, grip, updateFatLine } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { num } from '../scene/units.js';
import { createWalls } from '../scene/walls.js';

const { abs, ceil, max, min, round } = Math;

/** R in h·ft²·°F/Btu, returned as m²·K/W, from the exact foot, Btu and rankine. */
export const rIpToSi = (rIp) => (rIp * M_PER_FT ** 2 * K_PER_R * 3600) / J_PER_BTU;

const LAYERS = { ceiling: 60, wall: 25, fill: 23, board: 20, furnace: 0.5 / rIpToSi(1) };
const scenarios = [
  { id: 'wall', short: 'House wall', name: 'A wood-frame wall, R-20 and R-5', layer: 'wall', Tin: fromC(21), Tout: fromC(0), area: 40 },
  { id: 'ceiling', short: 'Attic ceiling', name: 'An attic ceiling, R-60', layer: 'ceiling', Tin: fromC(21), Tout: fromC(0), area: 80 },
  { id: 'mild', short: 'A milder day', name: 'The same wall on a milder day', layer: 'wall', Tin: fromC(21), Tout: fromC(10), area: 40 },
  { id: 'furnace', short: 'Furnace door', name: 'A furnace door, 0.5 m²·K/W', layer: 'furnace', Tin: fromC(900), Tout: fromC(60), area: 2 },
];
const hot = (s) => s.layer === 'furnace';
const WATCH = 6;
const time = clock({ end: () => WATCH, watch: WATCH });
const N = 160;
const EDGE = 0.22;

function build(ctx) {
  const stage = createStage(ctx);
  const x = { name: '', bare: true, n: 5, at: [-0.75, 4.8] };
  const top = createWindow(stage, { x: { ...x }, y: { name: 'T', unit: '°C', n: 4, at: [0.55, 3.2] } });
  const low = createWindow(stage, { x: { ...x }, y: { name: innerWidth <= 720 ? 'Q/T' : 'entropy flow Q/T', unit: 'W/K', n: 3, at: [-3.1, -0.75] } });
  const plate = stage.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: M.gold, transparent: true, opacity: 0.09, depthWrite: false })));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
  g.setIndex(Array.from({ length: N - 1 }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
  const grown = stage.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: M.red, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })), true);
  grown.frustumCulled = false;
  const line = (color, width, opacity, answer = true, points = 2) => stage.add(fatLine(new Array(3 * points).fill(0), { color, width, opacity }), answer);
  const knob = stage.bead(0.15, M.blue, false);
  const [heat, flow] = [createTrace(stage, 240), createTrace(stage, 240, M.red)];
  return {
    walls: createWalls(stage, [-3.45, 0.1]), stage, top, low, plate, grown, knob, heat, flow,
    base: line(M.white, 1.6, 0.6), link: line(M.white, 1.2, 0.35), given: line(M.yellow, 2.6, 0.8, false, 4),
    grips: { knob: grip(knob, 0.55), heat: grip(heat.dot, 0.5), flow: grip(flow.dot, 0.5) },
    tags: {
      room: stage.tag('', { cls: 'part', color: CSS.red, rank: 8, given: true }),
      out: stage.tag('', { cls: 'part', color: CSS.blue, rank: 8, given: true }),
      wall: stage.tag('through the wall', { cls: 'tick', rank: 4 }),
      here: stage.tag('', { cls: 'live', color: CSS.yellow, rank: 7, answer: true }),
      in: stage.tag('', { cls: 'part', rank: 7, answer: true }),
      leave: stage.tag('', { cls: 'part', color: CSS.red, rank: 7, answer: true }),
      made: stage.tag('', { cls: 'live', color: CSS.red, rank: 9, answer: true }),
      hint: stage.tag('Drag the outside', { cls: 'hint', rank: 8 }),
    },
    offered: true,
  };
}
const deg = (T) => `${String(Number(toC(T).toFixed(1))).replace('-', '−')} °C`;
const perK = (v) => `${num(v)} W/K`;

export default defineScene({
  id: 'wall', exam: 'u5', title: 'Heat through a wall', hint: 'Drag the outside temperature.', gapLimit: 1e-5, scenarios,
  scene: {
    views: { graph: { label: 'Wall and graphs', flat: true, dir: [0, 0, 1], at: [-0.15, 0.05, 0], w: 5.5, h: 4 } },
    hand: {
      parts: (h) => [{ grip: h.grips.knob, axis: 'y', part: 'Tout' }, { grip: h.grips.heat, axis: 'x', part: 't' }, { grip: h.grips.flow, axis: 'x', part: 't' }],
      down(s, h) { h.offered = false; Object.assign(s.run, { playing: false, stopAt: null, touched: true }); },
      move(s, h, v, { part }) {
        if (part === 't') s.t = WATCH * min(1, max(0, h.top.inv('x', v)));
        else { const step = hot(s) ? 5 : 0.5; s.Tout = fromC(round(min(toC(s.Tin) - 2, max(hot(s) ? 20 : -30, h.top.inv('y', v))) / step) * step); }
      },
    },
  },
  sliders: [
    ['Tout', 'Outside (°C)', (s) => (hot(s) ? [20, 300, 5] : [-30, 18, 0.5]), CSS.blue],
    ['Tin', 'Inside (°C)', (s) => (hot(s) ? [310, 1200, 10] : [19, 30, 0.5]), CSS.red],
    ['area', 'Area (m²)', (s) => (hot(s) ? [0.5, 6, 0.1] : [10, 200, 1])],
  ],
  get: (s, key) => Number((key === 'area' ? s.area : toC(s[key])).toFixed(2)),
  set(s, key, value) { s[key] = key === 'area' ? value : fromC(value); },
  note: 'Drag the blue dot. Drag a yellow or red dot through the wall.',
  ...time,
  sweep: (s) => (hot(s) ? { key: 'Tout', lo: fromC(20), hi: fromC(300) } : { key: 'Tout', lo: fromC(-10), hi: s.Tin - 2 }),
  compute(s) {
    const Tout = min(s.Tout, s.Tin - 0.5);
    const [rIp, rSi] = [LAYERS[s.layer], rIpToSi(LAYERS[s.layer])];
    const q = (s.area * (s.Tin - Tout)) / rSi;
    const sgen = reservoirGeneration(q, s.Tin, Tout);
    const share = min(1, max(0, (s.t ?? WATCH) / WATCH));
    const here = s.Tin + share * (Tout - s.Tin);
    return { Tin: s.Tin, Tout, rIp, rSi, area: s.area, q, qIp: (q * 3600) / J_PER_BTU, sIn: q / s.Tin, sOut: q / Tout, sgen, sgenR: (sgen * 3600 * K_PER_R) / J_PER_BTU, lost: Tout * sgen, share, here, flow: q / here };
  },
  verify(s, c) {
    // Each thin slice takes the heat in at one temperature and lets it out at a lower one.
    const n = 400;
    const step = (c.Tin - c.Tout) / n;
    const q = c.area / c.rSi * step * n;
    let made = 0;
    for (let i = 0; i < n; i++) { const T = c.Tin - (i + 0.5) * step; made += (q * step) / (T * T); }
    // What an ideal engine would have made of the same heat.
    const work = q * (1 - c.Tout / c.Tin);
    return max(abs(q / c.q - 1), abs(made / c.sgen - 1), abs(work / c.lost - 1));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, top, low, tags } = h;
    const now = { x: [-EDGE, 1 + EDGE] };
    top.fit({ ...now, y: hot(s) ? [0, ceil((toC(s.Tin) * 1.12) / 200) * 200] : [-32, 32] });
    // The scale starts at zero. It moves in steps, so the lines move and the frame does not.
    const [most, step] = [c.sOut * 1.3, 10 ** Math.floor(Math.log10(c.sOut * 1.3))];
    low.fit({ ...now, y: [0, [1, 2, 5, 10].find((k) => k * step >= most) * step] });
    top.face(ctx);
    low.face(ctx);
    const T = (u) => c.Tin + min(1, max(0, u)) * (c.Tout - c.Tin);
    const spots = Array.from({ length: 241 }, (_, i) => -EDGE + ((1 + 2 * EDGE) * i) / 240);
    const f = ((ctx.blind ? 0 : c.share) + EDGE) / (1 + 2 * EDGE);
    h.heat.draw(spots.map((u) => [top.X(u), top.Y(toC(T(u))), 0.03]), f * 240);
    // A problem gives both temperatures, so practice keeps their line and hides the entropy.
    updateFatLine(h.given, [-EDGE, 0, 1, 1 + EDGE].flatMap((u) => [top.X(u), top.Y(toC(T(u))), 0.02]));
    h.given.visible = !!ctx.blind;
    h.flow.draw(spots.map((u) => [low.X(u), low.Y(c.q / T(u)), 0.03]), f * 240);
    const p = h.grown.geometry.attributes.position;
    for (let i = 0; i < N; i++) { const u = (i / (N - 1)) * (1 + EDGE); const x = low.X(u); p.setXYZ(2 * i, x, low.Y(c.sIn), 0); p.setXYZ(2 * i + 1, x, low.Y(c.q / T(u)), 0); }
    p.needsUpdate = true;
    updateFatLine(h.base, [low.X(0), low.Y(c.sIn), 0.01, low.at.x[1], low.Y(c.sIn), 0.01]);
    const xh = top.X(c.share);
    updateFatLine(h.link, [xh, top.Y(toC(c.here)), 0.01, xh, low.Y(c.flow), 0.01]);
    h.link.visible = !ctx.blind && c.share > 0 && c.share < 1;
    h.plate.scale.set(top.X(1) - top.X(0), top.at.y[1] - low.at.y[0], 1);
    h.plate.position.set((top.X(0) + top.X(1)) / 2, (top.at.y[1] + low.at.y[0]) / 2, -0.05);
    h.knob.position.set(top.at.x[1], top.Y(toC(c.Tout)), 0.06);

    // The wall itself. The specks run at one pace, and more heat means more of them.
    const shown = ctx.blind ? 0 : c.share;
    const [cool, warm] = hot(s) ? [fromC(20), fromC(1000)] : [fromC(-5), fromC(24)];
    const spot = h.walls.draw(s.layer === 'ceiling' ? 'ceiling' : hot(s) ? 'furnace' : 'wall', {
      T, f: (t) => (t - cool) / (warm - cool), many: ctx.blind ? 0 : min(1, 0.25 + 0.75 * (c.q / c.area / (hot(s) ? 1700 : 9))), go: 0.12 * (s.t ?? WATCH), u: shown,
    });
    h.walls.here.visible = !ctx.blind;

    const small = innerWidth <= 720;
    const [L, R] = [top.at.x[0], top.at.x[1]];
    stage.say(tags.room, `${small ? '' : hot(s) ? 'furnace ' : 'room '}${deg(c.Tin)}`);
    stage.say(tags.out, `${small ? '' : 'outside '}${deg(c.Tout)}`);
    // Each stands on its own side of the wall: over and under a ceiling, left and right of the others.
    const lift = spot.high + 0.5;
    if (spot.up) {
      tags.room.position.set(spot.warm[0], spot.warm[1] - 0.25, 0);
      tags.out.position.set(spot.cold[0], spot.cold[1] + 0.35, 0);
    } else {
      tags.room.position.set(spot.warm[0] + 0.35, spot.warm[1] + lift, 0);
      tags.out.position.set(spot.cold[0] - 0.35, spot.cold[1] + lift, 0);
    }
    tags.wall.position.set(top.X(0.27), -0.1, 0);
    stage.say(tags.here, `${deg(c.here)}${small ? '' : `, ${perK(c.flow)}`}`);
    tags.here.position.set(min(R - 1, xh + 0.45), top.Y(toC(c.here)) + 0.42, 0);
    stage.show(tags.here, c.share > 0.14 && c.share < 0.86);
    stage.say(tags.in, `in ${perK(c.sIn)}`);
    tags.in.position.set(L + 0.95, low.Y(c.sIn) + 0.34, 0);
    stage.say(tags.leave, `out ${perK(c.sOut)}`);
    tags.leave.position.set(R - 0.95, low.Y(c.sOut) + 0.32, 0);
    stage.say(tags.made, `${small ? 'made' : 'made on the way'} ${perK(c.sgen)}`);
    const high = low.Y(c.sIn) - low.at.y[0] > 0.8;
    tags.made.position.set(high ? top.X(0.5) : top.X(0.32), high ? low.Y(c.sIn) - 0.45 : low.at.y[1] - 0.4, 0);
    tags.hint.position.set(R - (small ? 1.7 : 1.3), -0.1, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law: () => [String.raw`\dot Q=\dfrac{A(T_H-T_L)}{R}`, String.raw`\dot S_{\text{gen}}=\dfrac{\dot Q}{T_L}-\dfrac{\dot Q}{T_H}`],
  liveRows: (s, c) => term('heat Q', `${num(c.q)} W`) + term('R', `${num(c.rSi)} m²·K/W`) + term('entropy in, Q/T_H', perK(c.sIn)) + term('entropy out, Q/T_L', perK(c.sOut), CSS.red)
    + term('work an ideal engine would get', `${num(c.lost)} W`) + total('entropy made', perK(c.sgen)),
  coach(s, c) {
    if (hot(s)) return { title: 'The same heat, worth much less', body: `At ${deg(c.Tin)} this heat could have run an engine, for ${num(c.lost)} W of its ${num(c.q)} W. At ${deg(c.Tout)} it is only warm air. The energy is all still there. Its entropy is ${num(c.sOut / c.sIn)} times larger.` };
    if (s.layer === 'ceiling') return { title: 'Insulation cuts both', body: `Twice the wall's area, and still less heat: ${num(c.q)} W. The two temperatures are the same as for the wall, so the entropy made falls in the same ratio as the heat. The code asks for more in a ceiling.` };
    if (c.Tin - c.Tout < 13) return { title: 'Close temperatures, little entropy', body: `Halve the difference and the heat halves. Each joule also makes about half as much entropy, so the total is near a quarter: ${perK(c.sgen)}. Small differences are gentle, and that is why good heat exchangers are large.` };
    return { title: 'Nothing is lost but the use of it', body: `${num(c.q)} W goes in and ${num(c.q)} W comes out. Yet the entropy grows from ${perK(c.sIn)} to ${perK(c.sOut)}, all of it inside the wall. An ideal engine between the same two temperatures would have made ${num(c.lost)} W from this heat.` };
  },
});
