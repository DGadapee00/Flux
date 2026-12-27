/**
 * Composite: a block of straight fibres in epoxy, drawn with its true share of fibre and pulled, under its stiffness
 * between two bounds. The learner turns the fibres and changes how many there are.
 *
 * Shows that fibres stiffen a block only along their length: a few degrees off and most of the gain is lost, and the
 * block shears as it stretches. The formula at an angle is checked by turning the stress into the fibres' own axes, and
 * the bounds by adding up thin layers (packages/subjects/src/matsci/composite.js).
 */
import { KINDS, compositeClosed, compositeTurned, layers, ply } from '@flux/subjects/matsci/composite.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { createArea, ladder } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, mover, term, total } from '../scene/lab.js';
import { createFace, ink } from '../scene/section.js';
import { fig } from '../ui/format.js';

const { PI, abs, atan2, cos, max, min, round, sin } = Math;
const scenarios = [
  { id: 'along', short: 'Glass, along', name: 'Glass fibres along the pull', kind: 'glass', f: 50, deg: 0, goal: 50 },
  { id: 'across', short: 'Glass, across', name: 'Glass fibres across the pull', kind: 'glass', f: 50, deg: 90, goal: 50 },
  { id: 'carbon', short: 'Carbon, along', name: 'Carbon fibres along the pull', kind: 'carbon', f: 60, deg: 0, goal: 60 },
  { id: 'skew', short: 'Carbon, 10° off', name: 'Carbon fibres 10° off the pull', kind: 'carbon', f: 60, deg: 10, goal: 60 },
];
const MOST = 70;
const CUT = { x: [-1.35, 1.95], y: [-2.85, -1.35], nx: 440, ny: 200 };
const [MX, MY] = [(CUT.x[0] + CUT.x[1]) / 2, (CUT.y[0] + CUT.y[1]) / 2];
const [WIDE, HIGH] = [CUT.x[1] - CUT.x[0], CUT.y[1] - CUT.y[0]];
const PULL = 0.05; // GPa
const MORE = 15; // how many times too large the stretch is drawn
const THICK = 0.1; // of one fibre, in the scene
const ARM = 0.62;
const INK = { glass: ink(M.blue, 0x0b1a24, 0.05), carbon: ink(0x2b2f36) };
const RESIN = { glass: ink(M.gold, 0x1a1208, 0.62), carbon: ink(M.gold, 0x1a1208, 0.45) };

function build(ctx) {
  const stage = createStage(ctx);
  const map = createWindow(stage, { x: { name: 'fibres, share of the volume', unit: '%', at: [-2.6, 3.15] }, y: { name: 'stiffness', unit: 'GPa', at: [0.72, 3.1], n: 4 } });
  const line = (o) => createLines(stage, { most: 160, ...o });
  const tag = (text, more) => stage.tag(text, { cls: 'part', ...more });
  const [dot, hold] = [stage.bead(0.13, M.yellow), stage.bead(0.13, M.yellow)];
  const arrows = [1, -1].map((d) => stage.add(new THREE.ArrowHelper(new THREE.Vector3(d, 0, 0), new THREE.Vector3(0, MY, 0.1), 0.5, M.white, 0.2, 0.16)));
  const block = createFace(stage, CUT);
  block.face.matrixAutoUpdate = false;
  return {
    stage, map, dot, hold, arrows, block, pick: grip(dot, 0.42), turn: grip(hold, 0.45), between: createArea(stage, { color: M.blue, opacity: 0.13 }),
    up: line({ color: M.blue, width: 2.6, opacity: 1, answer: true }), low: line({ color: M.blue, width: 2.6, opacity: 1, answer: true }), here: line({ color: M.yellow, width: 2, opacity: 0.8, answer: true }), arm: line({ color: M.yellow, width: 2.6, opacity: 0.95, answer: true }),
    way: line({ color: M.white, width: 2, opacity: 0.8 }),
    tags: {
      now: tag('', { cls: 'part live', rank: 9, answer: true, color: CSS.yellow }), up: tag('pulled along', { rank: 6, answer: true, color: CSS.blue }), low: tag('pulled across', { rank: 5, answer: true, color: CSS.blue }),
      deg: tag('', { rank: 8, given: true, color: CSS.yellow }), was: tag('', { rank: 4, given: true }), hint: stage.tag('', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'composite', exam: 'u5', title: 'Composite', hint: 'Drag the yellow bead on the block and turn the fibres. Then change how many there are.', gapLimit: 1e-9, scenarios,
  scene: {
    views: { block: { label: 'Block', flat: true, dir: [0, 0, 1], at: [0, -0.05, 0], w: 3.62, h: 3.72 } },
    hand: {
      parts: (h) => [{ grip: h.turn, axis: 'xy', turn: true }, { grip: h.pick, axis: 'x' }],
      down(s, h) {
        h.offered = false;
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
        s.f = min(MOST, max(0, s.f));
      },
      move(s, h, at, part) {
        if (part.turn) s.deg = round(min(90, max(0, (atan2(at.y - MY, at.x - MX) * 180) / PI)));
        else s.f = round(min(MOST, max(0, h.map.inv('x', at))));
      },
    },
  },
  sliders: [
    ['deg', 'Fibres turned from the pull (°)', [0, 90, 1], CSS.yellow],
    ['f', 'Fibres (% of the volume)', [0, MOST, 1]],
  ],
  set(s, key, v) {
    s[key] = v;
    s.run.playing = false;
  },
  note: 'The pull is 50 MPa, and the stretch is drawn 15 times too large. The outline is the block at rest. The line for a pull across the fibres is the simple model, and real blocks are somewhat stiffer. Carbon fibres are stiff only along their length, which this leaves out.',
  // Play adds the fibres to bare epoxy.
  ...mover('f', { from: 0, to: (s) => s.goal, watch: 7 }),
  sweep: () => ({ key: 'deg', lo: 0, hi: 90 }),
  compute(s) {
    const q = { kind: s.kind, f: s.f / 100, deg: s.deg };
    const c = compositeClosed(q);
    return { ...c, gain: c.E / KINDS[s.kind].Em, kept: c.E / c.E1, stretch: 100 * PULL * c.ex, light: c.E / c.rho };
  },
  verify(s, c) {
    const q = { kind: s.kind, f: s.f / 100, deg: s.deg };
    const [t, l] = [compositeTurned(q), layers({ ...q, f: round(s.f * 10) / 1000 })];
    const flat = ply({ ...q, f: round(s.f * 10) / 1000 });
    return max(abs(t.ex - c.ex) / c.ex, abs(t.ey - c.ey) / c.ex, abs(t.gxy - c.gxy) / c.ex, abs(l.E1 - flat.E1) / flat.E1, abs(l.E2 - flat.E2) / flat.E2);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, map, tags } = h;
    const high = ladder(1.05 * ply({ kind: s.kind, f: MOST / 100 }).E1);
    map.fit({ x: [0, MOST], y: [0, high] }, h.was !== s.kind);
    h.was = s.kind;
    map.face(ctx);
    const P = (f, E, z = 0.08) => [map.X(f), map.Y(E), z];
    const curve = (get, z) => Array.from({ length: 71 }, (_, i) => { const f = (MOST * i) / 70; return P(f, get(f / 100), z); });
    h.up.draw(curve((f) => ply({ kind: s.kind, f }).E1));
    h.low.draw(curve((f) => ply({ kind: s.kind, f }).E2));
    h.between.draw((u) => { const p = ply({ kind: s.kind, f: (u * MOST) / 100 }); return [map.X(u * MOST), map.Y(p.E2), map.Y(p.E1), 0.02]; });
    h.here.draw(curve((f) => compositeClosed({ kind: s.kind, f, deg: s.deg }).E, 0.1));
    h.dot.position.set(...P(s.f, c.E, 0.3));

    // The block at its true share of fibre. Each stripe is one fibre thick, and the gaps make up the rest.
    const t = (s.deg * PI) / 180;
    const f = s.f / 100;
    const [ex, ey, g] = ctx.blind ? [0, 0, 0] : [c.ex, c.ey, c.gxy].map((v) => v * PULL * MORE);
    if (!ctx.blind) {
      const [cs, sn] = [cos(t), sin(t)];
      const pitch = f > 0 ? THICK / f : 1e9;
      h.block.paint(`${s.kind},${s.f.toFixed(2)},${s.deg}`, (k) => {
        const [x, y] = [((k % CUT.nx) / CUT.nx - 0.5) * WIDE, (Math.floor(k / CUT.nx) / CUT.ny - 0.5) * HIGH];
        const u = (-x * sn + y * cs) / pitch + 0.5;
        const v = abs(u - Math.floor(u) - 0.5) * pitch;
        const edge = min(1, max(0, (THICK / 2 - v) / 0.008 + 0.5));
        return RESIN[s.kind].map((r, i) => r + edge * (INK[s.kind][i] - r));
      });
    }
    // Stretch along x, shrink along y, and shear, half to each axis so that the block does not turn.
    h.block.face.matrix.set(1 + ex, g / 2, 0, MX, g / 2, 1 + ey, 0, MY, 0, 0, 1, 0, 0, 0, 0, 1);
    h.block.face.matrixWorldNeedsUpdate = true;
    const end = (WIDE / 2) * (1 + ex) + (HIGH / 2) * abs(g / 2);
    h.arrows.forEach((o, i) => { const d = i ? -1 : 1; o.position.set(MX + d * (end + 0.08), MY + (d * g * WIDE) / 4, 0.1); });
    h.hold.position.set(MX + ARM * cos(t), MY + ARM * sin(t), 0.4);
    h.arm.draw([[MX, MY, 0.3], [MX + ARM * cos(t), MY + ARM * sin(t), 0.3]]);
    h.way.draw(...(ctx.blind ? [-0.45, 0, 0.45].map((d) => [[MX - 0.6 * cos(t) - d * sin(t), MY - 0.6 * sin(t) + d * cos(t), 0.2], [MX + 0.6 * cos(t) - d * sin(t), MY + 0.6 * sin(t) + d * cos(t), 0.2]]) : []));
    h.pick.visible = h.turn.visible = !ctx.blind;

    const put = (o, words, x, y, on = true) => { stage.say(o, words); o.position.set(x, y, 0.5); stage.show(o, on); };
    const [Xd, Yd] = h.dot.position.toArray();
    put(tags.now, `${fig(c.E)} GPa`, max(-2, Xd - 0.62), Yd + (Yd > 1.2 ? 0.2 : 0.36));
    put(tags.up, 'pulled along', map.X(27), map.Y(ply({ kind: s.kind, f: 0.27 }).E1) + 0.42, abs(s.f - 27) > 14 || s.deg > 25);
    put(tags.low, 'pulled across', map.X(58), map.Y(ply({ kind: s.kind, f: 0.58 }).E2) + 0.2, s.deg < 14);
    put(tags.deg, `${fig(s.deg)}° from the pull`, MX, CUT.y[1] + 0.3);
    put(tags.was, 'pull 50 MPa', MX, CUT.y[0] - 0.3);
    put(tags.hint, 'Drag to turn', MX + 0.75, MY - 0.45, h.offered && !ctx.blind);
    return [];
  },
  law: (s) => (s.deg === 0 ? [String.raw`E_\text{along}=fE_f+(1-f)E_m`] : s.deg === 90 ? [String.raw`\frac{1}{E_\text{across}}=\frac{f}{E_f}+\frac{1-f}{E_m}`]
    : [String.raw`\frac1E=\frac{\cos^4\textcolor{#f4d345}{\theta}}{E_1}+\frac{\sin^4\textcolor{#f4d345}{\theta}}{E_2}`, String.raw`\quad+\left(\frac1G-\frac{2\nu}{E_1}\right)\cos^2\textcolor{#f4d345}{\theta}\,\sin^2\textcolor{#f4d345}{\theta}`]),
  liveRows(s, c) {
    return total('stiffness of the block', `${fig(c.E)} GPa`) + term('along the fibres', `${fig(c.E1)} GPa`, CSS.blue) + term('across them', `${fig(c.E2)} GPa`, CSS.blue) + term('against bare epoxy', `${fig(c.gain)} times`)
      + term('stretch under 50 MPa', `${fig(c.stretch)}%`) + term('density', `${fig(c.rho)} g/cm³`) + term('stiffness ÷ density', fig(c.light));
  },
  coach(s, c) {
    if (s.f < 3) return { title: 'Bare epoxy', body: `With no fibres the block has the stiffness of the epoxy, ${fig(KINDS[s.kind].Em)} GPa, whichever way you pull it.` };
    if (s.deg === 0) return { title: 'The fibres carry it', body: `Fibre and epoxy stretch together, and the fibre is far stiffer. So the fibres are ${fig(s.f)}% of the block and carry ${fig(100 * c.share)}% of the pull.` };
    if (s.deg <= 30) return { title: 'A few degrees cost a lot', body: `At ${fig(s.deg)}° the block keeps ${fig(100 * c.kept)}% of its best stiffness. The pull now shears the epoxy between the fibres, and the block leans over as it stretches.` };
    if (s.deg < 85) return { title: 'The epoxy gives way', body: `Most of the stretch is in the epoxy, and here it shears easily. ${c.E < c.E2 ? 'That makes this angle a little worse than a straight pull across.' : 'The fibres hardly help.'}` };
    return { title: 'One after another', body: `Fibre and epoxy sit in a row and carry the same pull, so the soft one does the stretching. ${fig(s.f)}% of stiff fibre makes the block only ${fig(c.gain)} times as stiff as bare epoxy.` };
  },
});
