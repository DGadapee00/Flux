/**
 * Shows one motion from two places: from the ground, and from something that turns. Both pictures run together.
 * On the turning one the acceleration comes in parts, laid tip to tail: a_rel, which it sees for itself, the pull
 * to the middle Ω²r, and the Coriolis part 2Ωv_rel, square to the motion. They always close on the one arrow the
 * ground sees. The last case swaps the table for the slotted rocker of a shaper.
 *
 * compute() adds the parts on the turning axes. verify() differentiates the place on the ground twice.
 */
import { slottedRocker, slottedRockerNumeric } from '@flux/subjects/mechanics/rotating.js';
import { tableRun } from '@flux/subjects/mechanics/rigid-runs.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock } from '@flux/shells/scene/clock.js';
import { signed, steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { defineScene, term, total } from '../scene/lab.js';
import { PURPLE, WHITE, take } from '@flux/shells/scene/parts.js';
import { arc, createLines, v3 } from '@flux/shells/scene/bodies.js';
import { fig } from '../ui/format.js';

const { PI, abs, atan2, cos, hypot, max, min, round, sin } = Math;
const DEG = PI / 180;
const N = 300;
const RIM = 2; // the table's radius, in metres
const table = { kind: 'walk', r0: 0.3, u: 1, W: 1, t: 0 };
const shaper = { kind: 'shaper', r: 0.1, d: 0.25, omega: 4, alpha: 0, phi: 0, t: 0 };
const scenarios = [
  { id: 'walk', short: 'Walk out', name: 'Walking straight out on a turntable', ...table },
  { id: 'coast', short: 'Let it slide', name: 'A puck let go on a slippery turntable', ...table, kind: 'coast', r0: 0.8, u: 0.6 },
  { id: 'round', short: 'Walk back round', name: 'Walking round against the turning', ...table, kind: 'round', r0: 1.3, u: 1.3 },
  { id: 'shaper', short: 'A shaper', name: 'The slotted rocker of a shaper', ...shaper },
];
const isShaper = (s) => s.kind === 'shaper';
const rocker = (s, phi) => slottedRocker({ r: s.r, d: s.d, phi: phi * DEG, omega: s.omega, alpha: s.alpha });
const turn = ([x, y], th) => [x * cos(th) - y * sin(th), x * sin(th) + y * cos(th)];
const end = (s) => (isShaper(s) ? (2 * PI) / s.omega : tableRun({ ...s, R: RIM, x0: s.r0 }).T);
const time = clock({ end });
const pace = (s) => { s.run.speed = end(s) / (isShaper(s) ? 9 : 7); };

/** Everything at one instant. `turned` is how far the turning axes have gone round; vectors are on those axes. */
function at(s, t) {
  if (!isShaper(s)) return tableRun({ ...s, R: RIM, x0: s.r0 }).at(t);
  const phi = s.phi + (s.omega * t) / DEG;
  const c = rocker(s, phi);
  return {
    c, phi, rel: [c.rho, 0], vRel: [c.vRel, 0], aRel: [c.aRel, 0], turned: c.theta / DEG, ground: c.P, vGround: c.vP, aGround: c.aP,
    centripetal: [-c.W * c.W * c.rho, 0], coriolis: [0, c.coriolis], swing: [0, c.Wd * c.rho], total: turn(c.aP, -c.theta), W: c.W,
  };
}
const MID = 2.35;

function build(ctx) {
  const stage = createStage(ctx);
  const lines = (color, width, opacity, answer = false, most = N + 1) => createLines(stage, { color, width, opacity, answer, most });
  const dot = (r, color, answer = false) => { const o = stage.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color })), answer); o.renderOrder = 8; return o; };
  const disc = () => { const o = stage.add(new THREE.Mesh(new THREE.CircleGeometry(1, 90), new THREE.MeshBasicMaterial({ color: M.blueD, transparent: true, opacity: 0.12, depthWrite: false }))); return o; };
  const side = (x) => {
    const bead = dot(0.12, M.yellow);
    return {
      x, bead, hold: grip(bead, 0.45), disc: disc(), rim: lines(M.white, 2.4, 0.7), spokes: lines(M.blueD, 1.6, 0.6), first: lines(M.white, 2, 0.75), posts: lines(M.white, 2.4, 0.7),
      trace: createTrace(stage, N + 1, M.yellow), arm: stage.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.34, 0.06), iron())), slot: stage.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.12, 0.07), new THREE.MeshBasicMaterial({ color: M.bg }))),
      crank: stage.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.13, 0.08), steel())), pins: [dot(0.09, 0x8b8783), dot(0.09, 0x8b8783)], v: stage.force(M.white, WHITE, 7), a: stage.force(M.purple, PURPLE, 9),
    };
  };
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  return {
    stage, ground: side(-MID), rider: side(MID),
    parts: [stage.force(M.teal, CSS.teal, 7), stage.force(M.gold, CSS.gold, 7), stage.force(M.red, CSS.red, 9), stage.force(M.blue, CSS.blue, 6)],
    tags: { ground: stage.tag('seen from the ground', { cls: 'part', rank: 9, given: true }), rider: tag(9, { given: true }), none: tag(8, { answer: true, color: PURPLE }), size: tag(5, { given: true }), hint: stage.tag('Pull the yellow dot', { cls: 'hint', rank: 10 }) },
    offered: true,
  };
}
/** Nothing to draw. */
const GONE = [];
const acc = (a) => `${fig(abs(a))} m/s²`;

export default defineScene({
  id: 'coriolis', exam: 'u5', title: 'Coriolis', hint: 'Pull the yellow dot along its path, in either picture.', gapLimit: 1e-4, scenarios,
  scene: {
    views: {
      both: { label: 'Side by side', flat: true, dir: [0, 0, 1], at: [0, 0.05, 0], w: 4.85, h: 3 },
      ground: { label: 'From the ground', flat: true, dir: [0, 0, 1], at: [-MID, 0.05, 0], w: 2.5, h: 2.95 },
      rider: { label: 'Turning with it', flat: true, dir: [0, 0, 1], at: [MID, 0.05, 0], w: 2.5, h: 2.95 },
    },
    hand: {
      parts: (h) => [h.ground, h.rider].map((o) => ({ grip: o.hold, track: () => ({ points: o.way, i: h.now }) })),
      down(s, h) { take(s, h); },
      move(s, h, i) { s.t = (i / N) * end(s); },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['W', 'The table turns at (rad/s)', [-2, 2, 0.05], CSS.blue], ['u', 'Speed over the table (m/s)', [0.2, 3, 0.05], CSS.yellow], ['r0', 'It starts this far out (m)', [0, 1.8, 0.05]],
    ['omega', 'The crank turns at (rad/s)', [0.5, 10, 0.1], CSS.yellow], ['r', 'Crank (m)', (s) => [0.04, round(s.d * 90) / 100, 0.005]], ['d', 'Between the pivots (m)', (s) => [round(s.r * 115) / 100, 0.4, 0.005]],
  ],
  hidden: (s, key) => (['omega', 'r', 'd'].includes(key) ? !isShaper(s) : isShaper(s)),
  note: 'Teal is the acceleration the turning axes see. Gold is Ω²r and red is 2Ωv. Together they make the purple arrow the ground sees.',
  ...time,
  pace,
  sweep: () => ({ key: 'u', lo: 0.2, hi: 3 }),
  compute(s) {
    const T = end(s);
    const t = min(max(s.t, 0), T);
    const q = at(s, t);
    const size = (v) => hypot(...v);
    const out = { t, tEnd: T, ground: size(q.aGround), vGround: size(q.vGround), aRel: size(q.aRel), pull: size(q.centripetal), cor: size(q.coriolis), rNow: size(q.rel), turned: q.turned, gx: q.ground[0], gy: q.ground[1], ax: q.aGround[0], ay: q.aGround[1] };
    if (!isShaper(s)) return { ...out, W: s.W, across: abs(2 * s.W * size(q.vRel)) };
    const tidy = (x) => (abs(x) < 1e-9 ? 0 : x);
    const { c } = q;
    return { ...out, phi: q.phi, rho: c.rho, W: tidy(c.W), Wd: tidy(c.Wd), vRel: tidy(c.vRel), coriolis: tidy(c.coriolis), WdWithout: tidy(c.WdWithout), theta: c.theta / DEG };
  },
  verify(s, c) {
    if (isShaper(s)) {
      const n = slottedRockerNumeric({ r: s.r, d: s.d, phi: c.phi * DEG, omega: s.omega, alpha: s.alpha });
      return max(abs(n.W - c.W) / (0.1 * s.omega + abs(c.W)), abs(n.Wd - c.Wd) / (0.1 * s.omega ** 2 + abs(c.Wd)));
    }
    // The walk itself, written on the ground and differenced: no parts, and no turning axes.
    const run = tableRun({ ...s, R: RIM, x0: s.r0 });
    const h = 1e-3 * c.tEnd;
    const t = min(c.tEnd - h, max(h, c.t));
    const [a, m, b] = [t - h, t, t + h].map((u) => run.at(u).ground);
    const n = [0, 1].map((i) => (b[i] - 2 * m[i] + a[i]) / (h * h));
    const now = this.compute({ ...s, t });
    const size = max(now.ground, now.pull, now.cor, now.aRel, 1e-9);
    return hypot(n[0] - now.ax, n[1] - now.ay) / size;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const T = end(s);
    const t = ctx.blind ? 0 : c.t;
    const q = at(s, t);
    const rows = Array.from({ length: N + 1 }, (_, i) => at(s, (i / N) * T));
    const now = round((t / T) * N);
    h.now = now;
    const machine = isShaper(s);
    const K = machine ? 3.9 / (s.d + s.r + 0.03) / 1.08 : 1;
    const drop = machine ? -1.95 : 0;
    // The rocker is drawn upright in its own picture.
    const stand = machine ? PI / 2 : 0;
    const spots = { ground: (p) => [-MID + K * p[0], drop + K * p[1]], rider: (p) => { const [x, y] = turn(p, stand); return [MID + K * x, drop + K * y]; } };
    const most = max(...rows.filter((_, i) => i % 10 === 0).flatMap((r) => [hypot(...r.aGround), hypot(...r.centripetal), hypot(...r.coriolis)]), 1e-9);
    const quick = max(...rows.filter((_, i) => i % 10 === 0).flatMap((r) => [hypot(...r.vGround), hypot(...r.vRel)]), 1e-9);
    const A = 1.25 / most;
    const V = 0.95 / quick;
    const th = q.turned * DEG;

    for (const [key, o] of [['ground', h.ground], ['rider', h.rider]]) {
      const spot = spots[key];
      const own = key === 'rider';
      const place = (r) => spot(own ? r.rel : r.ground);
      const path = rows.map((r) => [...place(r), 0.1]);
      o.way = path.map((p) => v3(...p));
      o.trace.draw(path, now);
      o.trace.dot.visible = false;
      const here = place(q);
      o.bead.position.set(...here, 0.3);
      o.hold.visible = !ctx.blind;
      // The table, with one line painted white. The ground's posts stay put in one picture and go round in the other.
      o.disc.visible = !machine;
      o.disc.position.set(o.x, 0, -0.05);
      o.disc.scale.setScalar(RIM);
      const face = own ? 0 : th;
      const spoke = (a, r0 = 0) => [[o.x + r0 * cos(a), r0 * sin(a)], [o.x + RIM * cos(a), RIM * sin(a)]];
      o.rim.draw(machine ? GONE : arc(o.x, 0, RIM, 0, 2 * PI, 90));
      o.spokes.draw(...(machine ? [GONE] : Array.from({ length: 11 }, (_, i) => spoke(face + ((i + 1) * PI) / 6))));
      o.first.draw(machine ? GONE : spoke(face));
      const still = own ? -th : 0;
      o.posts.draw(...(machine ? [GONE] : [0, 1, 2, 3, 4, 5].map((i) => { const a = still + (i * PI) / 3; return [[o.x + 2.12 * cos(a), 2.12 * sin(a)], [o.x + 2.3 * cos(a), 2.3 * sin(a)]]; })));
      // The shaper: a slotted arm on a pivot, and the crank whose pin runs in the slot.
      for (const m of [o.arm, o.slot, o.crank, ...o.pins]) m.visible = machine;
      if (machine) {
        const swing = own ? PI / 2 : q.c.theta;
        const lay = (m, a, b, z) => { m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z); m.scale.x = hypot(b[0] - a[0], b[1] - a[1]); m.rotation.z = atan2(b[1] - a[1], b[0] - a[0]); };
        const O = [o.x, drop];
        const along = (r) => [O[0] + K * r * cos(swing), O[1] + K * r * sin(swing)];
        lay(o.arm, O, along(s.d + s.r + 0.025), 0);
        lay(o.slot, along(s.d - s.r - 0.02), along(s.d + s.r + 0.012), 0.02);
        const C = own ? spot(turn([0, s.d], -q.c.theta)) : spot([0, s.d]);
        lay(o.crank, C, here, 0.16);
        o.pins[0].position.set(...O, 0.2);
        o.pins[1].position.set(...C, 0.25);
      }
      // Its velocity and its acceleration, as this place sees them.
      const arrow = (f, v, scale, text, from = here) => {
        const L = hypot(...v) * scale;
        if (L < 0.14 || ctx.blind) { f.hide(); return from; }
        const d = v3(v[0] / hypot(...v), v[1] / hypot(...v), 0);
        f.set(v3(...from, 0.34), d, L, text, v3(0.5 * d.x - 0.2 * d.y, 0.24 * (d.y < -0.3 ? -1 : 1) + 0.12 * d.y, 0));
        return [from[0] + L * d.x, from[1] + L * d.y];
      };
      const own2 = (v) => turn(v, stand);
      arrow(o.v, own ? own2(q.vRel) : q.vGround, V, '');
      stage.show(o.v.label, false);
      if (own) {
        // Tip to tail, so that they close on the purple arrow.
        const [rel, pull, cor, swing] = h.parts;
        let tip = arrow(rel, own2(q.aRel), A, 'a_rel');
        tip = arrow(pull, own2(q.centripetal), A, 'Ω²r', tip);
        tip = arrow(cor, own2(q.coriolis), A, '2Ωv', tip);
        if (q.swing) arrow(swing, own2(q.swing), A, 'speeding up', tip); else swing.hide();
        rel.label.element.textContent = 'a rel';
        arrow(o.a, own2(q.total), A, '');
        stage.show(o.a.label, false);
      } else arrow(o.a, q.aGround, A, `${steady(c.ground, most)} m/s²`);
    }
    stage.say(tags.rider, machine ? 'seen from the rocker' : 'seen from the table');
    tags.ground.position.set(-MID, 2.62, 0);
    tags.rider.position.set(MID, 2.62, 0);
    stage.say(tags.none, 'no acceleration');
    const g = spots.ground(q.ground);
    tags.none.position.set(g[0] + (g[0] > -MID + 1 ? -0.9 : 0.9), g[1] - 0.32, 0);
    stage.show(tags.none, c.ground < 0.01 * most);
    stage.say(tags.size, machine ? `crank ${fig(s.r)} m at ${fig(s.omega)} rad/s, pivots ${fig(s.d)} m apart` : `turning at ${fig(abs(s.W))} rad/s`);
    tags.size.position.set(0, -2.62, 0);
    stage.show(tags.size, ctx.blind);
    tags.hint.position.set(-MID, -2.68, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [{ object: h.ground.bead, r: 0.12 }, { object: h.rider.bead, r: 0.12 }];
  },
  law: (s) => [String.raw`\textcolor{#b58bc8}{\vec a}=\textcolor{#5cd0b3}{\vec a_{rel}}-\textcolor{#f0ac5f}{\Omega^2\vec r}+\textcolor{#fc6255}{2\vec\Omega\times\vec v_{rel}}${isShaper(s) ? String.raw`+\textcolor{#58c4dd}{\dot{\vec\Omega}\times\vec r}` : ''}`],
  liveRows(s, c) {
    if (isShaper(s)) return term('crank angle', `${fig(round(c.phi * 10) / 10)}°`) + term('rocker turns at Ω', `${signed(c.W)} rad/s`) + term('pin along the slot', `${signed(c.vRel)} m/s`) + term('Ω²ρ, toward the pivot', acc(c.pull), CSS.gold) + term('2Ωv', `${signed(c.coriolis)} m/s²`, CSS.red) + total('the rocker speeds up at', `${signed(c.Wd)} rad/s²`);
    return term('from the middle', `${steady(c.rNow, 1)} m`) + term('the table sees', acc(c.aRel), CSS.teal) + term('Ω²r, toward the middle', acc(c.pull), CSS.gold) + term('2Ωv, across the motion', acc(c.cor), CSS.red) + total('the ground sees', acc(c.ground));
  },
  coach(s, c) {
    if (isShaper(s)) return c.W >= 0 ? { title: 'The slow stroke', body: `The pin is on the far side, ${fig(c.rho)} m from the pivot, so the same pin speed swings the rocker slowly. It speeds up at ${signed(c.Wd)} rad/s². Leaving the red part out would give ${signed(c.WdWithout)}.` } : { title: 'The quick return', body: `The pin is close to the pivot, ${fig(c.rho)} m away. The same pin speed now swings the rocker back fast. A shaper cuts on the slow stroke and returns on this one.` };
    if (!s.W) return { title: 'Nothing turns', body: 'The two pictures are the same, and so are the accelerations.' };
    if (s.kind === 'coast') return { title: 'Straight, and curved', body: 'Nothing pushes the puck, so from the ground it goes straight. The table turns under it, so the table sees it curl away. Its rider needs the gold and red parts to explain a curve that no force makes.' };
    if (s.kind === 'round') return { title: s.u === abs(s.W) * s.r0 ? 'Standing still, by walking' : 'Walking against the turn', body: `The rider walks a circle at ${fig(s.u)} m/s. The red part points out at ${acc(c.cor)}, and the other two point in at ${acc(c.pull)} and ${acc(c.aRel)}. From the ground ${c.ground < 1e-6 ? 'they cancel and the walker stays in one place.' : `${acc(c.ground)} is left.`}` };
    return { title: 'A straight walk is a spiral', body: `The table sees a straight line at a steady speed, and no acceleration. The ground sees a spiral. The feet must push sideways at ${acc(c.cor)}, the same all the way out, and inward at Ω²r, which grows.` };
  },
});
