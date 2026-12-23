/**
 * Shows what a bar does when you pull it and let go. Up to yield it springs all the way back. Past yield it springs
 * back along the first slope and keeps the rest. Pulled again, it climbs that same line to where it left the curve.
 * The brace rod is the same curve in load and inches.
 *
 * The state is the strain now, `eps`, and the furthest strain the bar has been pulled to, `peak`.
 * compute() is the closed form. verify() sums the energy with Simpson's rule, marches the curve in small steps of
 * stress, and walks the bar out and back again step by step.
 *
 * Mild steel is a teaching model: E = 200 GPa, yield 250 MPa, then a slope of 10 GPa. Aluminium is a typical
 * 6061-T6: E = 68.9 GPa and a 0.2% offset yield of 276 MPa, with a Ramberg–Osgood exponent of 10 assumed. The brace
 * takes E = 29,000 ksi from the AISC specification and the 36 ksi minimum yield of ASTM A36. Its slope past yield,
 * its diameter and its length are assumed.
 */
import { M_PER_FT, M_PER_IN, N_PER_LBF, PA_PER_PSI } from '@flux/subjects/convert.js';
import { bilinear, bilinearEnergy, circleArea, permanentSet, rambergOsgood, rambergStress } from '@flux/subjects/mechanics/materials.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { PURPLE, createArea, ladder, take } from '@flux/shells/scene/parts.js';
import { createLoad, createPlate, rect, DARK } from '../scene/solid.js';
import { defineScene, term, total } from '../scene/lab.js';
import { fig } from '../ui/format.js';

const { abs, max, min, round } = Math;
const KSI = 1e3 * PA_PER_PSI;
const KIP = 1e3 * N_PER_LBF;
const MILLI = 1e-3;

export const STEEL = { E: 200e9, sigY: 250e6, Et: 10e9 };
export const ALUM = { E: 68.9e9, sigY: 276e6, n: 10 };
export const A36 = { E: 29000 * KSI, sigY: 36 * KSI, Et: 0.05 * 29000 * KSI };
const CARD = { steel: STEEL, alum: ALUM, a36: A36 };
/** The brace: 3/4 in across and 10 ft long. */
export const BRACE = { d: 0.75 * M_PER_IN, L: 10 * M_PER_FT };

const stressOn = (card, e) => (card.n ? rambergStress(e, card.E, card.sigY, card.n) : bilinear(e, card.E, card.sigY, card.Et).stress);
const strainOn = (card, s) => (card.n ? rambergOsgood(s, card.E, card.sigY, card.n) : s <= card.sigY ? s / card.E : card.sigY / card.E + (s - card.sigY) / card.Et);
const energyOn = (card, e, s) => (card.n ? s * e - (s * s) / (2 * card.E) - (0.002 * s * (s / card.sigY) ** card.n) / (card.n + 1) : bilinearEnergy(e, card.E, card.sigY, card.Et));
const OFFSET = ALUM.sigY / ALUM.E + 0.002;

const base = { mat: 'steel', L: 0.2, d: 12e-3, eps: 0, peak: 0, top: 0.01, span: 0.02, us: false, given: '' };
const scenarios = [
  { id: 'yielded', short: 'Mild steel', name: 'Mild steel, pulled past yield', ...base, eps: 0.01, peak: 0.01 },
  { id: 'steel', short: 'Below yield', name: 'Mild steel, kept below yield', ...base, span: 0.002, top: 0.0008, eps: 0.0008, peak: 0.0008 },
  { id: 'alum', short: 'Aluminium', name: '6061-T6, which has no corner', ...base, mat: 'alum', span: 0.012, top: OFFSET, eps: OFFSET, peak: OFFSET },
  { id: 'service', short: 'Brace rod', name: 'An A36 brace rod at 8 kip', ...base, ...BRACE, mat: 'a36', us: true, span: 0.0018, ...pulledTo(8) },
  { id: 'overload', name: 'The brace rod at 20 kip, past yield', ...base, ...BRACE, mat: 'a36', us: true, span: 0.0065, ...pulledTo(20) },
];
function pulledTo(kip) {
  const e = strainOn(A36, (kip * KIP) / circleArea(BRACE.d));
  return { top: e, eps: e, peak: e };
}
/** The strain the brace has at a load, on its first pull. */
export const braceStrain = (P, d = BRACE.d) => strainOn(A36, P / circleArea(d));

const LONG = 3; // the length between the gauge marks, in the picture
const X0 = -2.85;
const Y = 1.95; // the bar's middle
const DEEP = 0.34;
const STAY = PURPLE;
const clean = (x) => Number(x.toPrecision(10));
const stress = (s, x) => (s.us ? `${fig(clean(x / KSI))} ksi` : `${fig(clean(x / 1e6))} MPa`);
const force = (s, x) => (s.us ? `${fig(x / KIP)} kip` : `${fig(x / 1e3)} kN`);
const short = (x) => String(Number(x.toPrecision(3)));
const len = (s, x) => (s.us ? `${short(x / M_PER_IN)} in` : `${short(x / 1e-3)} mm`);
const milli = (x) => `${fig(x / MILLI)} millistrain`;

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'strain', unit: 'millistrain', at: [-2.95, 3.25], n: 5 }, y: { name: 'stress', unit: 'MPa', at: [-2.7, -0.05], n: 4 } });
  const line = (color, width, opacity, answer = true) => createLines(stage, { color, width, opacity, answer });
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const point = stage.bead(0.11, M.white);
  const strip = (color) => createArea(stage, { n: 1, color, opacity: 0.85 });
  return {
    stage, map, point, hold: grip(point, 0.6),
    ghost: line(M.white, 1.6, 0.4, false), bar: [0, 1, 2].map(() => createPlate(stage, { most: 4, edge: 0 })), rim: line(M.white, 1.8, 0.75, false), jaw: createPlate(stage, { color: DARK, edge: 0.4 }), jaw2: createPlate(stage, { color: DARK, edge: 0.4 }),
    marks: line(M.white, 3, 0.95, false), pull: createLoad(stage, { hold: true }),
    area: createArea(stage, { n: 160, color: M.teal, opacity: 0.2 }),
    all: line(M.white, 1.6, 0.28), went: line(M.red, 3.4, 0.95), back: line(M.teal, 3, 0.95), offset: line(M.white, 1.8, 0.6),
    stays: [strip(STAY), strip(STAY)], springs: [strip(M.teal), strip(M.teal)], drop: line(M.white, 1.4, 0.4),
    tags: {
      len: tag(7, { given: true }), stays: tag(9, { answer: true, color: STAY }), springs: tag(8, { answer: true, color: CSS.teal }), yield: tag(6, { answer: true }), offset: tag(5, { answer: true }),
      now: stage.tag('', { cls: 'live', rank: 7, answer: true, color: CSS.red }), hint: stage.tag('', { cls: 'hint', rank: 3 }), scale: tag(2),
    },
    offered: true,
  };
}

/** The run is one trip: out to `top`, then back until no load is left. `t` is the strain covered on that trip. */
const place = (s) => {
  const out = min(s.t, s.top);
  s.peak = out;
  s.eps = s.t > s.top ? 2 * s.top - s.t : out;
};
const setOf = (s) => { const card = CARD[s.mat]; const p = max(s.peak, s.eps); return permanentSet(p, stressOn(card, p), card.E); };
const endOf = (s) => 2 * s.top - permanentSet(s.top, stressOn(CARD[s.mat], s.top), CARD[s.mat].E);

export default defineScene({
  id: 'tension-test', exam: 'u2', title: 'Tension test', hint: 'Pull the yellow dot to stretch the bar, then let go.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { test: { label: 'The test', flat: true, dir: [0, 0, 1], at: [0.15, -0.28, 0], w: 4.05, h: 3.55 } },
    hand: {
      parts: (h) => [{ grip: h.pull.grip, axis: 'x' }, { grip: h.hold, axis: 'x', chart: true }],
      down(s, h) { take(s, h); h.from = null; },
      move(s, h, at, part) {
        // On the bar the hand moves the end by the stretch. On the graph it moves along the strain axis.
        const raw = part.chart ? h.map.range.x[0] + ((at + 2.95) / 6.2) * (h.map.range.x[1] - h.map.range.x[0]) : null;
        h.from ??= { at, eps: s.eps };
        const e = raw ?? h.from.eps + (at - h.from.at) / (LONG * h.gain);
        s.eps = max(setOf(s), min(s.span, e));
        s.peak = max(s.peak, s.eps);
      },
      // Letting go takes the load off, so the bar springs back.
      up(s, h) {
        h.held = false;
        s.top = s.peak;
        s.t = 2 * s.peak - s.eps;
        s.run.speed = s.span / 7;
        s.run.playing = s.eps > setOf(s) + 1e-9;
      },
    },
  },
  sliders: [
    ['peak', 'Pulled to (millistrain)', (s) => [0, s.span / MILLI, s.span < 0.005 ? 0.01 : 0.05]],
    ['P', 'Load (kip)', [0, 24, 0.1], CSS.yellow],
    ['L', 'Length (mm, or ft for the rod)', (s) => (s.us ? [4, 20, 0.5] : [50, 400, 10])],
    ['d', 'Diameter (mm, or in for the rod)', (s) => (s.us ? [0.5, 1.5, 0.125] : [6, 40, 1])],
  ],
  get: (s, key) => ({ peak: s.peak / MILLI, P: (stressOn(CARD[s.mat], s.peak) * circleArea(s.d)) / KIP, L: s.L / (s.us ? M_PER_FT : 1e-3), d: s.d / (s.us ? M_PER_IN : 1e-3) })[key],
  set(s, key, v) {
    if (key === 'L') s.L = v * (s.us ? M_PER_FT : 1e-3);
    else if (key === 'd') s.d = v * (s.us ? M_PER_IN : 1e-3);
    else {
      // A new bar, pulled once.
      s.peak = s.eps = min(1.6 * s.span, key === 'P' ? strainOn(CARD[s.mat], (v * KIP) / circleArea(s.d)) : v * MILLI);
      s.top = s.peak;
      s.run.playing = false;
    }
  },
  hidden: (s, key) => (key === 'P' && !s.us) || (key === 'peak' && s.us),
  note: 'The stretch is drawn many times too large, so that you can see it.',
  moves: true,
  pace(s) {
    s.t0 = 0;
    s.top = max(s.peak, s.eps) || s.top;
    s.t = 2 * s.top - s.eps;
    s.run.speed = max(1e-9, s.top / 4.5);
  },
  begin(s) {
    s.t = s.eps = s.peak = 0;
  },
  seek(s) {
    if (s.run.stopAt != null) place(s);
  },
  replay(s) {
    if (s.t >= endOf(s) - 1e-9) { s.t = s.eps = s.peak = 0; }
  },
  tick(dt, s) {
    if (!s.run.playing) return false;
    const end = endOf(s);
    s.t += dt * s.run.rate * s.run.speed;
    if (s.run.stopAt != null && s.t >= s.run.stopAt) {
      s.t = s.run.stopAt;
      Object.assign(s.run, { stopAt: null, playing: false });
    }
    if (s.t >= end) {
      s.t = end;
      s.run.playing = false;
    }
    place(s);
    return true;
  },
  sweep: () => ({ key: 'eps', lo: 0, hi: 0.02 }),
  compute(s) {
    const card = CARD[s.mat];
    const peak = max(s.peak, s.eps);
    const most = stressOn(card, peak);
    const set = permanentSet(peak, most, card.E);
    const eps = max(s.eps, set);
    const now = min(most, card.E * (eps - set));
    const A = circleArea(s.d);
    const climbing = eps >= peak - 1e-12;
    const slope = !climbing ? card.E : card.n ? 1 / (1 / card.E + (0.002 * card.n * (now / card.sigY) ** (card.n - 1)) / card.sigY) : now <= card.sigY * (1 + 1e-12) ? card.E : card.Et;
    const out = energyOn(card, peak, most);
    return {
      eps, peak, set, stress: now, most, E: card.E, sigY: card.sigY, ey: card.sigY / card.E, slope, A, P: now * A, delta: eps * s.L, kept: set * s.L, springs: eps - set,
      energy: out - (most * most - now * now) / (2 * card.E), gives: (now * now) / (2 * card.E), takes: out, Py: card.sigY * A, plastic: set > 1e-7,
    };
  },
  verify(s, c) {
    const card = CARD[s.mat];
    const simpson = (f, a, b, n = 400) => { if (b <= a) return 0; const h = (b - a) / n; let sum = f(a) + f(b); for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(a + i * h); return (sum * h) / 3; };
    const f = (e) => stressOn(card, e);
    // The area under the curve, split at the corner where there is one.
    const corner = card.n ? c.peak : min(c.peak, c.ey);
    const out = simpson(f, 0, corner) + simpson(f, corner, c.peak);
    // The curve from its slope: strain added up over small steps of stress.
    let e = 0;
    const N = 4000;
    const sum = (a, b) => { const ds = (b - a) / N; for (let i = 0; i < N; i++) { const x = a + (i + 0.5) * ds; e += ds * (card.n ? 1 / card.E + (0.002 * card.n * (x / card.sigY) ** (card.n - 1)) / card.sigY : x < card.sigY ? 1 / card.E : 1 / card.Et); } };
    const mid = card.n ? c.most : min(c.most, card.sigY);
    sum(0, mid);
    if (c.most > mid) sum(mid, c.most);
    // Take the load off in steps of stress, each along the first slope.
    let left = c.peak;
    for (let i = 0; i < 1000; i++) left -= c.most / 1000 / card.E;
    // The offset line: strain at yield less the elastic part is 0.2% for the fitted curve.
    const at = card.n ? abs(strainOn(card, card.sigY) - card.sigY / card.E - 0.002) / 0.002 : 0;
    return max(abs(out - c.takes) / max(c.takes, 1), abs(e - c.peak) / max(c.peak, 1e-12), abs(left - c.set) / max(c.peak, 1e-12), at, abs(c.energy + c.most ** 2 / 2 / card.E - c.gives - c.takes) / max(c.takes, 1));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, map } = h;
    const card = CARD[s.mat];
    const tells = (k) => !ctx.blind || s.given.includes(k);
    const fresh = h.was !== s.scenarioId;
    // The most strain on the graph is drawn as four tenths of the bar.
    const wide = max(s.span, 1.05 * c.peak);
    h.wide = fresh || !h.wide ? wide : h.wide + (wide - h.wide) * min(1, 7 * ctx.dt);
    h.gain = 0.4 / h.wide;
    const end = X0 + LONG * (1 + h.gain * c.eps);
    const rest = X0 + LONG * (1 + h.gain * c.set);
    const home = X0 + LONG;
    // The sides draw in: 0.3 of the part that springs back, and half of the part that stays.
    const w = DEEP * (1 - 0.5 * h.gain * (0.3 * (c.eps - c.set) + 0.5 * c.set));
    const outline = (e, b) => [[X0 - 0.28, Y - 0.46], [X0, Y - b], [e, Y - b], [e + 0.28, Y - 0.46], [e + 0.28, Y + 0.46], [e, Y + b], [X0, Y + b], [X0 - 0.28, Y + 0.46]];
    const shape = outline(end, w);
    [[shape[0], shape[1], shape[6], shape[7]], [shape[1], shape[2], shape[5], shape[6]], [shape[2], shape[3], shape[4], shape[5]]].forEach((q, i) => h.bar[i].draw(q));
    h.rim.draw([...shape, shape[0]]);
    h.jaw.draw(rect(X0 - 0.62, Y - 0.54, X0 - 0.28, Y + 0.54));
    h.jaw2.draw(rect(end + 0.28, Y - 0.54, end + 0.62, Y + 0.54));
    const moved = end - home > 0.03;
    h.ghost.draw(...(moved ? [[[home, Y - 0.72], [home, Y + 0.72]]] : []));
    h.marks.draw([[X0, Y - w, 0.1], [X0, Y + w, 0.1]], [[end, Y - w, 0.1], [end, Y + w, 0.1]]);

    h.pull.set([end + 0.64, Y], [1, 0], c.P > 0 ? 0.22 + (0.5 * c.stress) / stressOn(card, wide) : 0.16, tells('P') ? force(s, c.P) : '', [0.42, 0.36]);
    h.pull.knob.visible = h.pull.grip.visible = !ctx.blind;
    h.hold.visible = !ctx.blind;

    // What stays and what springs back: under the bar, and again along the strain axis.
    const band = (o, a, b, y, tall = 0.09) => { o.mesh.visible = b - a > 0.012; o.draw((u) => [a + u * (b - a), y, y + tall, 0.35]); };
    const low = Y - 0.98;
    band(h.stays[0], home, rest, low);
    band(h.springs[0], rest, end, low);
    stage.say(tags.len, tells('L') ? (s.us ? `${fig(s.L / M_PER_FT)} ft of rod` : `${fig(s.L / 1e-3)} mm at first`) : '');
    tags.len.position.set((X0 + home) / 2 - 0.35, Y - 0.72, 0.4);
    stage.show(tags.len, tells('L'));
    stage.say(tags.stays, `stays ${len(s, c.kept)}`);
    tags.stays.position.set(home - 0.95, low - 0.28, 0.4);
    stage.show(tags.stays, c.set * h.gain * LONG > 0.012);
    stage.say(tags.springs, `springs back ${len(s, c.delta - c.kept)}`);
    tags.springs.position.set(home + 1.65, low - 0.28, 0.4);
    stage.show(tags.springs, (c.eps - c.set) * h.gain * LONG > 0.02);

    // The graph: the same pull as stress and strain, or for the brace as load and inches.
    const bare = ctx.blind;
    const kind = `${s.us},${bare},${s.us ? s.L + ',' + s.d : ''}`;
    if (kind !== h.kind) {
      map.label(s.us ? { x: { name: 'stretch', unit: 'in', times: s.L / M_PER_IN, bare }, y: { name: 'load', unit: 'kip', times: circleArea(s.d) / KIP, bare } } : { x: { name: 'strain', unit: 'millistrain', times: 1e3, bare }, y: { name: 'stress', unit: 'MPa', times: 1e-6, bare } });
    }
    h.kind = kind;
    map.fit({ x: [0, wide], y: [0, 1.15 * max(stressOn(card, wide), 1.02 * c.most)] }, fresh);
    map.face(ctx);
    const spot = (e, v) => [map.X(e), map.Y(v), 0.05];
    const curve = (a, b, n = 70) => { const out = []; for (let i = 0; i <= n; i++) { const e = a + ((b - a) * i) / n; out.push(spot(e, stressOn(card, e))); } if (!card.n && a < c.ey && b > c.ey) { out.push(spot(c.ey, card.sigY)); out.sort((p, q) => p[0] - q[0]); } return out; };
    h.all.draw(curve(0, wide));
    h.went.draw(c.peak > 0 ? curve(0, c.peak) : []);
    h.back.draw(...(c.peak > c.eps + 1e-9 || c.plastic ? [[spot(c.peak, c.most), spot(c.set, 0)]] : []));
    h.back.o.material.opacity = c.peak > c.eps + 1e-9 ? 0.95 : 0.35;
    const off = card.n ? min(wide, 0.002 + (1.05 * stressOn(card, wide)) / card.E) : 0;
    h.offset.draw(...(card.n ? Array.from({ length: 14 }, (_, i) => [0, 0.55].map((q) => { const e = 0.002 + ((off - 0.002) * (i + q)) / 14; return spot(e, card.E * (e - 0.002)); })) : []));
    // The area is the energy the bar has taken in and not given back.
    h.area.mesh.visible = c.takes > 0;
    h.area.draw((u) => { const e = u * c.peak; const top = map.Y(stressOn(card, e)); const under = e > c.eps ? map.Y(max(0, card.E * (e - c.set))) : map.Y(0); return [map.X(e), under, max(under, top), 0.02]; });
    const floor = map.Y(0);
    band(h.stays[1], map.X(0), map.X(c.set), floor - 0.045);
    band(h.springs[1], map.X(c.set), map.X(c.eps), floor - 0.045);
    h.point.position.set(map.X(c.eps), map.Y(c.stress), 0.2);
    h.hold.position.copy(h.point.position);
    h.drop.draw([spot(c.eps, 0), spot(c.eps, c.stress)]);
    stage.say(tags.now, stress(s, c.stress));
    // On the curve the number stands above the point. On the way back it stands beside it.
    const back = c.peak > c.eps + 1e-9;
    const edge = c.eps < 0.16 * wide;
    tags.now.position.set(map.X(c.eps) + (back ? 0.85 : edge ? 0.8 : -0.35), map.Y(c.stress) + (back ? 0.05 : edge ? -0.12 : 0.32), 0.3);
    stage.show(tags.now, c.stress > 0.02 * card.sigY);
    stage.say(tags.yield, card.n ? `0.2% yield ${stress(s, card.sigY)}` : `yields at ${s.us ? force(s, c.Py) : stress(s, card.sigY)}`);
    tags.yield.position.set(map.X(card.n ? OFFSET : c.ey) + 1.25, map.Y(card.sigY) - 0.36, 0.3);
    stage.show(tags.yield, map.X(c.ey) < 2);
    stage.say(tags.offset, 'slope E, from 0.2%');
    tags.offset.position.set(map.X(0.0032) + 1.25, map.Y(card.E * 0.0012), 0.3);
    stage.show(tags.offset, !!card.n);
    stage.say(tags.scale, `stretch drawn ×${fig(round(h.gain))}`);
    tags.scale.position.set(X0 + 0.42, Y + 0.9, 0.3);
    stage.show(tags.scale, !ctx.blind);
    stage.say(tags.hint, 'Pull the yellow dot, then let go');
    tags.hint.position.set(1.75, Y + 0.95, 0.5);
    stage.show(tags.hint, h.offered && !ctx.blind);
    h.was = s.scenarioId;
    return [];
  },
  law: () => [String.raw`\textcolor{#fc6255}{\sigma}=E\varepsilon\quad\text{below yield}`, String.raw`\textcolor{#b58bc8}{\varepsilon_p}=\varepsilon-\textcolor{#5cd0b3}{\frac{\sigma}{E}}`],
  liveRows: (s, c) => term('load', force(s, c.P), CSS.yellow) + term('stress', stress(s, c.stress), CSS.red) + term('strain', milli(c.eps)) + term('energy taken in', s.us ? `${fig(c.energy * c.A * s.L / (N_PER_LBF * M_PER_IN))} in·lb` : `${fig(c.energy / 1e3)} kJ/m³`)
    + term('springs back', milli(c.springs), CSS.teal) + total('stays', milli(c.set)),
  coach(s, c) {
    const off = c.peak > c.eps + 1e-9;
    if (off && !c.plastic) return { title: 'It goes back the way it came', body: `The bar never reached yield, so the way back is the way out. With the load off, nothing stays.` };
    if (off) return { title: 'Back down the first slope', body: `The load comes off along a line of slope E, not along the curve. ${milli(c.peak - c.set)} springs back and ${milli(c.set)} stays. Pull again and the bar climbs this same line. It does not yield until ${stress(s, c.most)}.` };
    if (s.mat === 'alum') return { title: 'No corner to point at', body: `This metal bends over slowly, so yield is a rule: draw a line of slope E from 0.2% strain and read where it meets the curve. That is ${stress(s, c.sigY)}. Let go there and the bar slides down that line and keeps 0.2%.` };
    if (c.plastic) return { title: 'Past yield', body: `The slope has dropped from ${stress(s, c.E / 1e3)} per millistrain to ${stress(s, c.slope / 1e3)}. Most of the stretch since the corner will stay. Let go to see how much.` };
    return s.us ? { title: 'Still springs back', body: `The rod yields at ${force(s, c.Py)}. At ${force(s, c.P)} it is ${len(s, c.delta)} longer, and that is PL/AE. Take the load off and it returns to its old length.` }
      : { title: 'The first slope is E', body: `Stress is E times strain here: ${stress(s, c.E / 1e3)} for each millistrain. Yield is at ${milli(c.ey)}.` };
  },
});
