/**
 * Shows which bar of a truss works hardest as a load crosses it. The load hangs from the bottom chord, so the two
 * joints beside it share it. Statics alone then sets the force in every bar, and each force over its bar's area is
 * the stress. The diagonal is pressed while the load is on one side of it and pulled when it has passed.
 *
 * compute() solves all the joints at once. verify() cuts through three bars and balances the left part, adds up the
 * stresses of a unit load at each joint, and closes joint D by hand.
 */
import { axialStress, requiredArea } from '@flux/subjects/mechanics/materials.js';
import { methodOfSections, solveTruss } from '@flux/subjects/mechanics/truss.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { take } from '@flux/shells/scene/parts.js';
import { createLoad, sign } from '../scene/solid.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { fig } from '../ui/format.js';

const { abs, atan2, hypot, max, min, round, sqrt } = Math;
/** Three panels of 2 m, 2 m deep. */
const J = { A: { x: 0, y: 0, z: 0 }, B: { x: 2, y: 0, z: 0 }, C: { x: 4, y: 0, z: 0 }, D: { x: 6, y: 0, z: 0 }, E: { x: 2, y: 2, z: 0 }, F: { x: 4, y: 2, z: 0 } };
const MEMBERS = [['A', 'B'], ['B', 'C'], ['C', 'D'], ['A', 'E'], ['E', 'F'], ['F', 'D'], ['B', 'E'], ['C', 'F'], ['B', 'F']];
const NAMES = MEMBERS.map((m) => m.join(''));
/** The chords include the sloped end posts. The web is the verticals and the diagonal. */
const WEB = new Set(['BE', 'CF', 'BF']);
const DECK = ['A', 'B', 'C', 'D'];
const SPAN = 6;
/** The section through BC, BF and EF, keeping the left part. */
const KEEP = ['A', 'B', 'E'];
/** Two thirds of the way from B to C, a load of 3P puts P on B and 2P on C. */
export const TWO_JOINTS = 10 / 3;

const base = { W: 60e3, x: TWO_JOINTS, Ac: 400e-6, Aw: 400e-6, sY: 250e6, FS: 2, pick: '', asks: '' };
const scenarios = [
  { id: 'even', short: 'Equal bars', name: 'Every bar has the same area', ...base },
  { id: 'thin-web', short: 'Thin web', name: 'The verticals and the diagonal are thinner', ...base, Aw: 300e-6 },
  { id: 'at-b', name: 'The load at joint B', ...base, x: 2, pick: 'BF' },
  { id: 'heavy', short: 'Aluminium', name: 'A heavier load on aluminium', ...base, W: 105e3, Ac: 600e-6, Aw: 450e-6, sY: 270e6, FS: 2.5 },
];

/** How a load at x lands on the bottom joints: the two beside it share it, the nearer one taking more. */
export function landing(W, x) {
  const i = min(2, max(0, Math.floor(x / 2)));
  const f = (x - 2 * i) / 2;
  return { [DECK[i]]: W * (1 - f), [DECK[i + 1]]: W * f };
}
const trussOf = (loads) => ({ joints: J, members: MEMBERS, supports: { A: 'pin', D: 'rollerY' }, loads: Object.fromEntries(Object.entries(loads).map(([k, v]) => [k, { x: 0, y: -v }])) });

/** The bars' forces, areas and stresses. A state with only P is the load of 3P that puts P on B and 2P on C. */
export function memberTable({ P, W = 3 * P, x = TWO_JOINTS, Ac, Aw }) {
  const sol = solveTruss(trussOf(landing(W, x)));
  return {
    sol,
    rows: NAMES.map((name) => {
      const group = WEB.has(name) ? 'web' : 'chord';
      const A = group === 'chord' ? Ac : Aw;
      return { name, group, F: sol.forces[name], A, sigma: axialStress(sol.forces[name], A) };
    }),
  };
}
const biggest = (rows, key) => rows.reduce((a, r) => (abs(r[key]) > abs(a[key]) ? r : a), rows[0]);
/** Forces in every bar for 1 N on each bottom joint. Any load on the deck is a mix of these. */
const UNIT = Object.fromEntries(DECK.map((j) => [j, solveTruss(trussOf({ [j]: 1 })).forces]));
const areaOf = (s, name) => (WEB.has(name) ? s.Aw : s.Ac);

const LIFT = 0.75; // the bottom chord's height in the picture
const at = (j) => [J[j].x - 3, J[j].y + LIFT];
const GREY = new THREE.Color(0x5b6069);
const MPa = (x) => `${fig(abs(x) / 1e6)} MPa`;
const kN = (x) => `${fig(abs(x) / 1e3)} kN`;

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'where the load hangs', unit: 'm', at: [-3, 3], step: 1 }, y: { name: 'stress', unit: 'MPa', at: [-3.35, -1.35], n: 4 } });
  const line = (color, width, opacity, answer = true) => createLines(stage, { color, width, opacity, answer });
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const bar = (answer) => { const o = stage.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.05), new THREE.MeshBasicMaterial({ color: GREY })), answer); return o; };
  const bars = Object.fromEntries(MEMBERS.map(([p, q]) => {
    const [a, b] = [at(p), at(q)];
    const place = (o, z) => { o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z); o.rotation.z = atan2(b[1] - a[1], b[0] - a[0]); };
    const [plain, ink] = [bar(false), bar(true)];
    place(plain, 0);
    place(ink, 0.06);
    const hold = grip(stage.group, 0.34);
    hold.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.1);
    return [p + q, { plain, ink, hold, long: hypot(b[0] - a[0], b[1] - a[1]), a, b }];
  }));
  const pin = new THREE.SphereGeometry(0.1, 20, 14);
  for (const j of Object.keys(J)) {
    const o = stage.add(new THREE.Mesh(pin, steel()));
    o.position.set(...at(j), 0.15);
    const up = J[j].y > 0;
    const t = stage.tag(j, { cls: 'name', rank: 4 });
    t.position.set(at(j)[0] + ({ A: -0.3, B: -0.2, C: 0.2, D: 0.3 }[j] || 0), at(j)[1] + (up ? 0.3 : j === 'A' || j === 'D' ? 0.1 : 0.25), 0.2);
  }
  // A pin at A holds it both ways. The roller at D can move sideways.
  const foot = (x, roll) => {
    const y = LIFT - 0.12;
    return [[[x, y], [x - 0.2, y - 0.3], [x + 0.2, y - 0.3], [x, y]], ...(roll ? [[[x - 0.26, y - 0.42], [x + 0.26, y - 0.42]]] : [[[x - 0.26, y - 0.3], [x + 0.26, y - 0.3]]])];
  };
  createLines(stage, { width: 2, opacity: 0.8 }).draw(...foot(-3, false), ...foot(3, true));
  const block = stage.add(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.3), steel()));
  const wheel = stage.add(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 12, 28), steel()));
  return {
    stage, map, bars, block, wheel, rope: line(M.white, 2, 0.8, false), hold: grip(block, 0.5), lands: [createLoad(stage, { rank: 7 }), createLoad(stage, { rank: 7 })],
    all: line(M.white, 1.2, 0.22), pulled: line(M.red, 3.4, 0.95), pressed: line(M.blue, 3.4, 0.95), now: line(M.white, 1.4, 0.4, false), limit: line(M.white, 1.6, 0.5, false), dot: stage.bead(0.1, M.red),
    tags: {
      bars: Object.fromEntries(NAMES.map((n) => [n, stage.tag('', { cls: 'live', rank: 6, answer: true })])),
      load: tag(9, { given: true, color: CSS.yellow }), who: stage.tag('', { cls: 'live', rank: 9, answer: true }), limit: tag(5, { given: true }), key: tag(4, { answer: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'truss-stress', exam: 'u1', title: 'Truss stress', hint: 'Slide the load along the truss. Tap a bar to follow its stress below.', gapLimit: 1e-9, scenarios,
  scene: {
    views: { truss: { label: 'The truss', flat: true, dir: [0, 0, 1], at: [0, -0.32, 0], w: 3.95, h: 3.85 } },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x', load: true }, ...NAMES.map((name) => ({ grip: h.bars[name].hold, axis: 'x', name }))],
      down(s, h, part) {
        if (part.load) { take(s, h); return; }
        s.pick = s.pick === part.name ? '' : part.name;
        s.dirty = true;
      },
      move(s, h, x, part) { if (part.load) s.x = min(SPAN, max(0, round((x + 3) * 50) / 50)); },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['x', 'Where the load hangs (m from A)', [0, SPAN, 0.02]], ['W', 'Load (kN)', [15, 180, 1], CSS.yellow],
    ['Ac', 'Area of the chords (mm²)', [100, 1000, 10]], ['Aw', 'Area of the web (mm²)', [100, 1000, 10]], ['FS', 'Factor of safety to keep', [1.2, 4, 0.1]],
  ],
  get: (s, key) => ({ x: +s.x.toFixed(2), W: s.W / 1e3, Ac: s.Ac * 1e6, Aw: s.Aw * 1e6, FS: s.FS })[key],
  set(s, key, v) { s[key] = v * { x: 1, W: 1e3, Ac: 1e-6, Aw: 1e-6, FS: 1 }[key]; },
  note: 'The web is the two verticals and the diagonal. The other six bars, with the sloped ends, are the chords.',
  ...mover('x', { to: SPAN, watch: 11 }),
  sweep: () => ({ key: 'x', lo: 0, hi: SPAN }),
  compute(s) {
    const { sol, rows } = memberTable(s);
    const maxF = biggest(rows, 'F');
    const maxS = biggest(rows, 'sigma');
    const need = (group) => requiredArea(max(...rows.filter((r) => r.group === group).map((r) => abs(r.F))), s.sY, s.FS);
    // Between two joints every stress is a straight line, so the worst of the crossing is with the load at a joint.
    const worst = ['B', 'C'].flatMap((j) => NAMES.map((name) => ({ name, joint: j, sigma: (s.W * UNIT[j][name]) / areaOf(s, name) }))).reduce((a, r) => (abs(r.sigma) > abs(a.sigma) + 1 ? r : a));
    return {
      rows, x: s.x, loads: landing(s.W, s.x), Ay: sol.reactions.A.y, Dy: sol.reactions.D.y,
      forces: Object.fromEntries(rows.map((r) => [r.name, r.F])), stresses: Object.fromEntries(rows.map((r) => [r.name, r.sigma])),
      Fmax: abs(maxF.F), FmaxMember: maxF.name, sigmaMax: abs(maxS.sigma), sigmaMaxMember: maxS.name, webGoverns: maxS.group === 'web',
      FS: abs(maxS.sigma) > 1 ? s.sY / abs(maxS.sigma) : null, AcNeed: need('chord'), AwNeed: need('web'), allow: s.sY / s.FS, worst, diagonal: rows.at(-1).sigma,
    };
  },
  verify(s, c) {
    const scale = max(s.W, 1);
    const loads = landing(s.W, s.x);
    const sec = methodOfSections(trussOf(loads), KEEP);
    let gap = max(...sec.cut.map((m) => abs(m.force - c.forces[m.member])));
    for (const name of NAMES) gap = max(gap, abs(Object.entries(loads).reduce((sum, [j, w]) => sum + w * UNIT[j][name], 0) - c.stresses[name] * areaOf(s, name)));
    // Joint D alone: the roller takes W x / 6, less what lands on D itself, and the 45° bar carries it.
    gap = max(gap, abs(-sqrt(2) * ((s.W * s.x) / SPAN - (loads.D || 0)) - c.forces.FD));
    gap = max(gap, abs(c.Ay + c.Dy - s.W));
    return gap / scale;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, map } = h;
    const X = s.x - 3;
    const follow = s.pick || c.sigmaMaxMember;
    for (const r of c.rows) {
      const b = h.bars[r.name];
      const thick = 0.045 + 0.0055 * sqrt(r.A * 1e6);
      b.plain.scale.set(b.long, thick, 1);
      b.ink.scale.set(b.long, thick, 1);
      const use = min(1, abs(r.sigma) / c.allow);
      b.ink.material.color.copy(GREY).lerp(new THREE.Color(sign(r.sigma)[0]), abs(r.sigma) < 1 ? 0 : 0.12 + 0.88 * use);
      const o = tags.bars[r.name];
      stage.say(o, r.name === follow && abs(r.sigma) > 1 ? `${steady(abs(r.sigma) / 1e6, 100)} MPa` : abs(r.sigma) < 1e3 ? '0' : steady(abs(r.sigma) / 1e6, 100));
      o.element.style.color = abs(r.sigma) < 1e3 ? '' : sign(r.sigma)[1];
      o.userData.rank = r.name === follow ? 8 : 6;
      const flatBar = abs(b.a[1] - b.b[1]) < 0.01;
      o.position.set((b.a[0] + b.b[0]) / 2 + (r.name === 'BE' ? 0.36 : r.name === 'CF' ? -0.33 : r.name === 'BF' ? -0.18 : 0), (b.a[1] + b.b[1]) / 2 + (flatBar ? 0.25 : r.name === 'BE' ? 0.5 : r.name === 'CF' ? -0.14 : r.name === 'BF' ? -0.18 : 0), 0.3);
      b.hold.visible = !ctx.blind;
    }
    // The load hangs from a wheel on the chord.
    const drop = LIFT - 0.98;
    h.wheel.position.set(X, LIFT + 0.02, 0.25);
    h.rope.draw([[X, LIFT, 0.2], [X, drop, 0.2]]);
    h.block.position.set(X, drop, 0.2);
    stage.say(tags.load, kN(s.W));
    tags.load.position.set(X + (X > 2 ? -0.75 : 0.75), drop, 0.3);
    const lands = Object.entries(c.loads);
    h.lands.forEach((o, i) => {
      const [j, w] = lands[i];
      const p = at(j);
      const long = (0.75 * w) / s.W;
      // What lands on A or D goes straight into the support.
      if (j === 'A' || j === 'D' || w < 0.04 * s.W || abs(p[0] - X) < 0.12) o.hide();
      else o.set([p[0], p[1] - 0.08], [0, -1], ctx.blind && s.asks === 'share' ? 0.4 : max(0.16, long), ctx.blind && s.asks === 'share' ? '' : kN(w), [p[0] > X ? 0.5 : -0.5, 0.02]);
    });

    // Every bar's stress against the load's place, straight below the truss. The one followed is bright.
    const top = 1.08 * max(c.allow, abs(c.worst.sigma));
    const bare = ctx.blind;
    if (bare !== h.bare) map.label({ y: { bare, times: 1e-6 } });
    h.bare = bare;
    if (!h.held) map.fit({ x: [0, SPAN], y: [-top, top] }, h.was !== s.scenarioId);
    map.face(ctx);
    const path = (name) => DECK.map((j, i) => [2 * i, (s.W * (UNIT[j][name] || 0)) / areaOf(s, name)]);
    const spot = ([x, v], z = 0.05) => [map.X(x), map.Y(v), z];
    h.all.draw(...NAMES.filter((n) => n !== follow).map((n) => path(n).map((q) => spot(q))));
    const halves = { up: [], down: [] };
    const p = path(follow);
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]];
      if (a[1] * b[1] < 0) {
        const m = [a[0] + ((b[0] - a[0]) * a[1]) / (a[1] - b[1]), 0];
        halves[a[1] > 0 ? 'up' : 'down'].push([a, m]);
        halves[b[1] > 0 ? 'up' : 'down'].push([m, b]);
      } else halves[a[1] + b[1] >= 0 ? 'up' : 'down'].push([a, b]);
    }
    h.pulled.draw(...halves.up.map((l) => l.map((q) => spot(q, 0.08))));
    h.pressed.draw(...halves.down.map((l) => l.map((q) => spot(q, 0.08))));
    const dash = (v) => Array.from({ length: 20 }, (_, i) => [spot([i * 0.3 + 0.03, v]), spot([i * 0.3 + 0.2, v])]);
    h.now.draw([spot([s.x, -top]), spot([s.x, top])]);
    const here = c.stresses[follow];
    h.dot.position.set(...spot([s.x, here], 0.12));
    h.dot.material.color.set(sign(here)[0]);
    stage.say(tags.who, `${follow} ${abs(here) < 1e3 ? 'carries nothing' : here > 0 ? 'is pulled' : 'is pressed'}`);
    tags.who.element.style.color = abs(here) < 1e3 ? '' : sign(here)[1];
    const right = s.x < 3;
    tags.who.position.set(map.X(s.x) + (right ? 1.05 : -1.05), map.Y(here) + (here > 0 === abs(here) < 0.75 * top ? 0.24 : -0.24), 0.2);
    h.limit.draw(...(bare ? [] : [...dash(c.allow), ...dash(-c.allow)]));
    stage.show(tags.limit, !bare);
    stage.say(tags.limit, `limit ${fig(c.allow / 1e6)}`);
    tags.limit.position.set(-2.4, map.Y(c.allow) - 0.17, 0.1);
    stage.say(tags.key, 'MPa in each bar. Red is pulled, blue is pressed');
    tags.key.position.set(0, LIFT + 2.68, 0.2);
    stage.say(tags.hint, 'Slide the load');
    tags.hint.position.set(X + (X > 1 ? -1.1 : 1.1), drop - 0.36, 0.2);
    stage.show(tags.hint, h.offered && !ctx.blind);
    h.was = s.scenarioId;
    return [];
  },
  law: () => [String.raw`\sigma=\frac{F}{A}`, String.raw`\mathrm{FS}=\frac{\sigma_Y}{\sigma_{\max}}`],
  liveRows: (s, c) => term('the ends hold', `${kN(c.Ay)}, ${kN(c.Dy)}`) + term(`most force, ${c.FmaxMember}`, kN(c.Fmax)) + term(`most stress, ${c.sigmaMaxMember}`, MPa(c.sigmaMax), sign(c.stresses[c.sigmaMaxMember])[1])
    + term('factor of safety now', c.FS ? fig(c.FS) : 'nothing loaded') + total('smallest areas for the target', `${fig(c.AcNeed * 1e6)}, ${fig(c.AwNeed * 1e6)} mm²`),
  coach(s, c) {
    if (s.pick === 'BF') return { title: 'The diagonal changes sides', body: `With the load at B the diagonal BF is ${UNIT.B.BF > 0 ? 'pulled' : 'pressed'}. With it at C it is ${UNIT.C.BF > 0 ? 'pulled' : 'pressed'}. A bar like this has to be safe both ways, and a pressed one can also buckle.` };
    const w = c.worst;
    if (abs(w.sigma) > c.allow) return { title: `${w.name} goes past the target`, body: `Over the whole crossing the largest stress is ${MPa(w.sigma)}, in ${w.name}, with the load at ${w.joint}. The target allows ${MPa(c.allow)}. Only its own area can change that: the forces come from the load and the shape.` };
    if (c.sigmaMaxMember !== c.FmaxMember) return { title: 'Stress decides, not force', body: `${c.FmaxMember} carries the most force, ${kN(c.Fmax)}. ${c.sigmaMaxMember} carries less, but it is thinner, so its stress is the largest: ${MPa(c.sigmaMax)}.` };
    return { title: 'The areas do not change the forces', body: `Every bar is straight and pinned at its ends, so it is only pulled or pressed. The load and the shape set its force. Its own area then sets the stress. Over the crossing the worst is ${MPa(w.sigma)}, in ${w.name}, with the load at ${w.joint}.` };
  },
});
