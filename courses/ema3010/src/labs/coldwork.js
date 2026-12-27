/**
 * Cold work: a copper bar on its own stress–strain curve, with a section of its grains below. The learner pulls the
 * bar past yield, lets go and pulls again. Then, in the second kind of scenario, heats it for an hour.
 *
 * Shows that a metal remembers the most it has been pulled: it yields again where it left off, because the pulling
 * tangled its dislocations. Heating grows new grains without the tangle, and the strength goes back. The curves are
 * checked by marching each from its own rate equation (packages/subjects/src/matsci/coldwork.js).
 */
import { COPPER, flow, headStart, softYield, worked, workedByRates } from '@flux/subjects/matsci/coldwork.js';
import { createGrains } from '@flux/subjects/matsci/grains.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { createFace, ink, row } from '../scene/section.js';
import { fig, sci } from '../ui/format.js';

const { abs, exp, log, max, min, round, sqrt } = Math;
const HOUR = 3600;
const [EMAX, TLO, THI] = [1, 20, 750];
const NECK = COPPER.n - headStart();
const pulled = { mode: 'pull', u: 1, load: 1, TC: 20 };
const heated = { ...pulled, mode: 'heat', first: 0 };
const scenarios = [
  { id: 'twice', short: 'Pull it twice', name: 'Pull, let go, pull again', ...pulled, first: 0.2, e: 0.42 },
  { id: 'wire', short: 'Draw a wire', name: 'A wire drawn to half its area', ...pulled, first: 0, e: 0.693 },
  { id: 'anneal', short: 'Heat the wire', name: 'The drawn wire, an hour in a furnace', ...heated, e: 0.693, TC: 300 },
  { id: 'light', short: 'Heat a light bend', name: 'Copper worked a little, then heated', ...heated, e: 0.15, TC: 300 },
  { id: 'hot', short: 'Too hot', name: 'The drawn wire, an hour at 700 °C', ...heated, e: 0.693, TC: 700 },
];

const CUT = { x: [-2.95, 3.2], y: [-3.35, -1.62], nx: 360, ny: 101 };
const WIDE = 250; // micrometres across the section
const BAR = { x: -2.8, y: -0.75, long: 2.05, thick: 0.5 };
const barEnd = (e) => BAR.x + BAR.long * exp(e);
const heat = (s) => s.mode === 'heat';
/** Where the pull has got to: strain worked in, and the share of the yield stress on the bar. */
function progress(s) {
  if (heat(s)) return { e: s.e, load: 0 };
  const two = s.first > 0 && s.first < s.e - 1e-6;
  if (s.u >= 1) return { e: s.e, load: s.load, back: two };
  if (!two) return { e: s.e * min(1, s.u / 0.95), load: 1 };
  if (s.u < 0.36) return { e: (s.first * s.u) / 0.36, load: 1 };
  if (s.u < 0.5) return { e: s.first, load: 1 - (s.u - 0.36) / 0.14, down: true };
  if (s.u < 0.64) return { e: s.first, load: (s.u - 0.5) / 0.14, back: true, up: true };
  return { e: s.first + ((s.e - s.first) * (s.u - 0.64)) / 0.36, load: 1, back: true };
}

const [OLD, NEW] = [[ink(M.gold, 0x000000, 0.42), ink(M.gold, 0x000000, 0.18), ink(M.gold, 0x000000, 0.78)], [ink(M.blue, 0x000000, 0.4), ink(M.blue, 0x000000, 0.12), ink(M.blue, 0x000000, 0.72)]];
const mix = (a, b, f) => a.map((v, i) => v + f * (b[i] - v));

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: '', unit: '', at: [-2.6, 3.15], n: 5 }, y: { name: 'stress', unit: 'MPa', at: [0.52, 3.1], step: 100 } });
  const line = (o) => createLines(stage, { most: 420, ...o });
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  const dot = stage.bead(0.13, M.yellow);
  const bar = stage.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.3), new THREE.MeshStandardMaterial({ color: M.gold, roughness: 0.45, metalness: 0.3 })));
  const clamp = stage.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.75, 0.4), new THREE.MeshStandardMaterial({ color: 0x4b4a4c, roughness: 0.8 })));
  clamp.position.set(BAR.x - 0.11, BAR.y, 0);
  const jaw = stage.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, 0.4), new THREE.MeshStandardMaterial({ color: M.yellow, roughness: 0.6 })));
  return {
    stage, map, dot, bar, jaw, clamp, pick: grip(dot, 0.42), hold: grip(jaw, 0.42),
    whole: line({ color: M.yellow, width: 1.8, opacity: 0.42, answer: true }), past: line({ color: M.yellow, width: 4, opacity: 1, answer: true }),
    levels: line({ color: M.white, width: 1.4, opacity: 0.5, answer: true }), neck: line({ color: M.red, width: 1.5, opacity: 0.7, answer: true }), ruler: line({ color: M.white, width: 3, opacity: 0.9 }),
    grains: createGrains(CUT.nx, CUT.ny, WIDE), metal: createFace(stage, CUT),
    shares: row(stage, ['', ''].map(() => tag('', { rank: 7, answer: true })), CUT.y[1] + 0.2, [-1.9, 3.2]),
    tags: {
      now: tag('', { cls: 'part live', rank: 9, answer: true, color: CSS.yellow }), T: tag('', { cls: 'part live', rank: 8, given: true, color: CSS.red }),
      neck: tag('a pulled bar necks', { rank: 5, answer: true, color: CSS.red }), a: tag('', { rank: 6, answer: true }), b: tag('', { rank: 6, answer: true }),
      ruler: tag('50 µm', { rank: 6, given: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
}
const pull = mover('u', { from: 0, to: 1, watch: 9 });
const warm = mover('TC', { from: TLO, to: (s) => scenarios.find((x) => x.id === s.scenarioId)?.TC ?? 300, watch: 8 });
const by = (s) => (heat(s) ? warm : pull);

export default defineScene({
  id: 'coldwork', exam: 'u6', title: 'Cold work', hint: 'Drag the yellow jaw to pull the bar, let go, and pull again. Then heat the wire and watch its section.', gapLimit: 1e-3, scenarios,
  scene: {
    views: { bar: { label: 'Bar', flat: true, dir: [0, 0, 1], at: [0, -0.08, 0], w: 3.62, h: 3.72 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x', jaw: true }, { grip: h.pick, axis: 'x' }],
      down(s, h) {
        h.offered = false;
        const p = progress(s);
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
        if (heat(s)) return;
        // Taking hold again starts a new pull from the strain already in the bar.
        Object.assign(s, { e: max(p.e, 0), first: p.e, u: 1, load: 1 });
      },
      move(s, h, at, part) {
        if (heat(s)) {
          s.TC = 5 * round(min(THI, max(TLO, h.map.inv('x', at))) / 5);
          return;
        }
        const e = min(EMAX, part.jaw ? log(max(0.1, at - 0.1 - BAR.x) / BAR.long) : h.map.inv('x', at));
        // Strain does not come back out. Moving back only takes the load off.
        s.load = e < s.e - 0.02 ? 0 : 1;
        if (e > s.e) s.e = Math.round(e * 1000) / 1000;
      },
      up(s) {
        if (!heat(s)) s.load = 0;
      },
    },
  },
  sliders: [
    ['e', 'True strain worked in', [0, EMAX, 0.005], CSS.yellow],
    ['TC', 'An hour in the furnace at (°C)', [TLO, THI, 5], CSS.red],
  ],
  hidden: (s, key) => key === 'TC' && !heat(s),
  set(s, key, v) {
    s[key] = v;
    if (key === 'e' && !heat(s)) Object.assign(s, { u: 1, load: 1, first: min(s.first, v) });
    s.run.playing = false;
  },
  note: 'Pure copper, starting with grains of 50 µm. Its curve has measured constants, K = 325 MPa and n = 0.54. How fast it softens in the furnace is a model with chosen constants. The dark lines stand for dislocations. They are drawn 100 times too far apart, in proportion.',
  // Play pulls the bar, lets it go and pulls again, or warms the furnace.
  moves: true,
  ...Object.fromEntries(['pace', 'begin', 'seek', 'replay'].map((f) => [f, (s) => by(s)[f](s)])),
  tick: (dt, s) => by(s).tick(dt, s),
  sweep: (s) => (heat(s) ? { key: 'TC', lo: TLO, hi: THI } : { key: 'e', lo: 0, hi: EMAX }),
  compute(s) {
    const p = progress(s);
    const w = worked({ e: p.e, TC: heat(s) ? s.TC : null, t: HOUR });
    return { ...w, stress: p.load * w.cold, load: p.load, again: !!p.back, apart: 1e6 / sqrt(w.rho), needed: heat(s) ? s.TC : null };
  },
  verify(s, c) {
    const two = workedByRates({ e: c.e, TC: heat(s) ? s.TC : null, t: HOUR });
    return max(abs(two.sy - c.sy) / c.sy, abs(two.X - c.X), abs(two.d - c.d) / c.d);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, map, tags } = h;
    const hot = heat(s);
    if (h.mode !== s.mode) {
      h.mode = s.mode;
      map.label({ x: hot ? { name: 'an hour in the furnace at', unit: '°C', step: 100 } : { name: 'true strain', unit: '', step: 0.2 }, y: { name: hot ? 'yield strength after' : 'stress' } });
      map.fit({ x: hot ? [0, THI] : [-0.02, EMAX], y: [0, 380] }, true);
    }
    map.face(ctx);
    const P = (x, y, z = 0.08) => [map.X(x), map.Y(y), z];
    const curve = (f, a, b, n = 90, z) => (b > a ? Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return P(x, f(x), z); }) : []);
    let now;
    if (hot) {
      const after = (T) => worked({ e: s.e, TC: T, t: HOUR }).sy;
      now = P(s.TC, c.sy, 0.3);
      if (h.we !== s.e) { h.we = s.e; h.whole.draw(curve(after, TLO, THI, 160)); }
      h.past.draw(curve(after, TLO, s.TC, 120, 0.1));
      h.levels.draw([P(0, c.cold), P(THI, c.cold)], [P(0, c.soft), P(THI, c.soft)]);
    } else {
      h.we = null;
      const [a, b] = [min(s.first, c.e), c.e];
      now = P(c.e, c.stress, 0.3);
      h.whole.draw([P(0, 0), P(0, c.soft)], curve(flow, 0, EMAX));
      // Up the elastic line, along the curve, down where it was let go, and up again. The elastic part is too steep to see lean.
      const back = s.u >= 1 ? s.first > 0 : c.again || c.load < 1;
      h.past.draw([P(0, 0, 0.1), P(0, c.soft * (c.e > 0 ? 1 : c.load), 0.1)], curve(flow, 0, b, 90, 0.1), ...(back && s.first > 0 ? [[P(a, 0, 0.1), P(a, flow(a), 0.1)]] : []), ...(c.load < 1 && c.e > 0 ? [[P(b, 0, 0.1), P(b, c.cold, 0.1)]] : []));
      h.levels.draw();
    }
    h.neck.draw(...(hot ? [] : Array.from({ length: 12 }, (_, i) => [P(NECK, 28 * i, 0.04), P(NECK, 28 * i + 15, 0.04)])));
    h.dot.position.set(...now);

    // The bar keeps its volume: longer by eᵉ, thinner by the root of that.
    const end = barEnd(c.e);
    h.bar.scale.set(end - BAR.x, BAR.thick * exp(-c.e / 2), 1);
    h.bar.position.set((BAR.x + end) / 2, BAR.y, 0);
    h.bar.material.emissive.setHex(M.red).multiplyScalar(hot ? 0.55 * min(1, max(0, (s.TC - 350) / 400)) : 0);
    h.jaw.visible = h.clamp.visible = !hot;
    h.jaw.position.set(end + 0.1, BAR.y, 0);
    h.hold.visible = !ctx.blind && !hot;
    h.pick.visible = !ctx.blind;

    if (!ctx.blind) {
      const key = [c.e, c.X, c.d].map((v) => v.toFixed(3)).join();
      if (h.cutKey !== key) {
        h.cutKey = key;
        h.grains.worked({ old: COPPER.d, e: c.e, step: 100 * c.apart, X: c.X, d: c.d });
        const { fresh, tone, ink: dark } = h.grains;
        h.metal.paint(key, (k) => { const [a, b, z] = fresh[k] ? NEW : OLD; return mix(mix(a, b, tone[k]), z, dark[k]); });
      }
    }
    h.shares([{ text: `worked ${fig(round(1000 * (1 - c.X)) / 10)}%`, color: 'var(--gold)', on: hot && c.X < 0.9995 }, { text: `new grains ${fig(round(1000 * c.X) / 10)}%`, color: 'var(--blue)', on: hot && c.X > 0.0005 }]);
    const mm = (CUT.x[1] - CUT.x[0]) / WIDE;
    h.ruler.draw([[CUT.x[0] + 0.1, CUT.y[1] + 0.09, 0.2], [CUT.x[0] + 0.1 + 50 * mm, CUT.y[1] + 0.09, 0.2]]);
    const put = (t, words, x, y, on = true) => { stage.say(t, words); t.position.set(x, y, 0.4); stage.show(t, on); };
    put(tags.ruler, '50 µm', CUT.x[0] + 0.45, CUT.y[1] + 0.3);
    const [X, Y] = now;
    const word = hot ? `yields at ${fig(c.sy)} MPa` : c.load > 0.99 ? `${fig(c.cold)} MPa` : c.load > 0.01 ? `${fig(c.stress)} MPa` : 'let go';
    put(tags.now, word, hot ? min(2.1, X + 1.1) : min(2.6, X + 0.62), hot ? Y + 0.3 : c.load > 0.99 ? Y - 0.28 : Y + 0.2);
    put(tags.T, `${fig(s.TC)} °C`, 0.2, BAR.y + 0.05, hot);
    put(tags.neck, 'a pulled bar necks', map.X(NECK) + 0.1, map.at.y[1] + 0.12, !hot);
    put(tags.a, 'before heating', 2.35, map.Y(c.cold) + 0.17, hot);
    put(tags.b, 'never worked', -1.9, map.Y(c.soft) + 0.17, hot && s.TC > 230);
    put(tags.hint, hot ? 'Drag the yellow dot' : 'Drag the yellow jaw', hot ? -1.5 : min(2.2, end + 0.1), hot ? 2.75 : BAR.y - 0.5, h.offered && !ctx.blind);
    return [];
  },
  law: (s) => (s && heat(s) ? [String.raw`X=1-e^{-\ln2\,(t/t_{1/2})^2}`, String.raw`\sigma_y=X\sigma_\text{new}+(1-X)\sigma_\text{worked}`] : [String.raw`\sigma=K(\varepsilon_0+\textcolor{#f4d345}{\varepsilon})^{\,n}`, String.raw`\sigma-\sigma_\text{soft}=M\alpha Gb\sqrt{\rho}`]),
  liveRows(s, c) {
    if (heat(s)) return total('yields at', `${fig(c.sy)} MPa`) + term('before heating', `${fig(c.cold)} MPa`) + term('new grains', `${fig(round(1000 * c.X) / 10)}%`, CSS.blue) + (c.X > 0.01 ? term('their size', `${fig(c.d)} µm`, CSS.blue) : '') + term('strain left before necking', fig(c.left));
    return total('next yields at', `${fig(c.cold)} MPa`) + term('never worked', `${fig(c.soft)} MPa`) + term('strain worked in', fig(c.e), CSS.yellow) + term('area taken off', `${fig(100 * c.cut)}%`)
      + term('dislocation line', `${sci(c.rho, 2)} m in each m³`) + term('strain left before necking', fig(c.left));
  },
  coach(s, c) {
    if (heat(s)) {
      if (c.X < 0.02) return { title: 'Too cool to change', body: `At ${fig(s.TC)} °C atoms move too little in an hour. The tangle stays, and so does the strength. A little of the strain does relax here, which this model leaves out.` };
      if (c.X < 0.98) return { title: 'New grains eat the old ones', body: `New grains start where the metal is most tangled, and grow into it. Each one is free of the tangle, so it yields at only ${fig(c.fresh)} MPa. ${fig(round(1000 * c.X) / 10)}% of the metal is new.` };
      if (c.d > 40) return { title: 'Soft, and too coarse', body: `Nothing is left to replace, so the new grains eat each other. They are ${fig(c.d)} µm across now, and the copper yields at ${fig(c.sy)} MPa. Bent, such coarse metal turns rough like orange peel. This is the grain-size lab run backwards.` };
      return { title: 'Soft again', body: `All of the metal is new, in grains of ${fig(c.d)} µm. It yields at ${fig(c.sy)} MPa, and it can be drawn again: it takes a true strain of ${fig(c.left)} before it necks, against ${fig(max(0, COPPER.n - headStart() - s.e))} before heating.` };
    }
    if (c.e < 0.005) return { title: 'Soft copper', body: `Its grains hold few dislocations, so slip runs freely and the bar yields at ${fig(c.soft)} MPa.` };
    if (c.load < 0.5) return { title: 'It keeps the strain, and the strength', body: `Let go, the bar springs back by less than a thousandth. The rest is there to stay. Pull again, and nothing gives until ${fig(c.cold)} MPa, where it left off.` };
    if (c.e > NECK) return { title: 'Past what a pull can do', body: `A bar pulled freely would have necked at a strain of ${fig(NECK)}, where hardening no longer makes up for the thinning. A die squeezes the wire as it pulls, so it can go on. This wire has ${fig(100 * c.cut)}% of its area taken off, and has no stretch left.` };
    return { title: 'Slip gets in its own way', body: `Pulling makes new dislocations, and they block each other. They are about ${fig(1000 * c.apart)} nm apart now. The bar yields at ${fig(c.cold)} MPa, ${fig(c.cold / c.soft)} times where it began.` };
  },
});
