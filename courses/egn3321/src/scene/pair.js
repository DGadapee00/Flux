/**
 * The two drawings of Newton's laws for a rigid body, side by side: every force on it, and what they add up to, m a
 * at the mass centre and I α about it. Both show the body as it stands now. No sums: a lab gives every number.
 */
import { CSS, M } from '@flux/shells/scene/stage.js';
import { PURPLE } from '@flux/shells/scene/parts.js';
import { arc, createLines, v3 } from '@flux/shells/scene/bodies.js';

const { PI, abs, hypot, max } = Math;
const APART = 2.15;
const INK = { W: [M.blue, CSS.blue], N: [M.green, CSS.green], f: [M.red, CSS.red], P: [M.yellow, CSS.yellow] };

export function createPair(stage, x0) {
  const line = (more = {}) => createLines(stage, { width: 2.2, opacity: 0.8, most: 260, ...more });
  const [body, twin] = [line(), line({ opacity: 0.45 })];
  const forces = Object.fromEntries(Object.entries(INK).map(([k, [color, css]]) => [k, stage.force(color, css, 7)]));
  const kinetic = [0, 1].map(() => stage.force(M.purple, PURPLE, 7));
  const turn = line({ color: M.purple, answer: true });
  const words = [stage.tag('the forces', { cls: 'part', rank: 4, given: true, x: x0 - APART, y: 2.75 }), stage.tag('what they add up to', { cls: 'part', rank: 4, answer: true, x: x0 + APART, y: 2.75 }), stage.tag('=', { cls: 'name', rank: 8, given: true, x: x0 })];
  const couple = stage.tag('', { color: PURPLE, rank: 7, answer: true });
  return {
    words,
    /**
     * `shape` is a list of chains round the mass centre. `forces` is `{ W: { at, v, text, side } }`, at a place from the
     * mass centre, and a force missing from it is not drawn. `ma` holds one or two `{ v, text, side }`. `spin` is
     * `{ way, text }`, counterclockwise when `way` is positive. `most` is the force drawn longest.
     */
    draw({ shape, list, ma, spin, most, long = 1.7, ring = 0.5 }) {
      const K = long / most;
      const [L, R] = [[x0 - APART, 0], [x0 + APART, 0]];
      const put = (o, c, { at = [0, 0], v, text, side = [0, 0.25], into }) => {
        const F = hypot(...v) * K;
        if (F < 0.14) { o.hide(); return; }
        const d = v3(v[0], v[1], 0).normalize();
        // A push ends where it touches. Every other force starts there.
        const from = v3(c[0] + at[0], c[1] + at[1], 0.3);
        if (into) from.addScaledVector(d, -F);
        o.set(from, d, F, text, v3(...side, 0));
      };
      body.draw(...shape.map((c) => c.map(([x, y]) => [L[0] + x, L[1] + y])));
      twin.draw(...shape.map((c) => c.map(([x, y]) => [R[0] + x, R[1] + y])));
      for (const k of Object.keys(forces)) if (list[k]) put(forces[k], L, list[k]); else forces[k].hide();
      kinetic.forEach((o, i) => { if (ma[i]) put(o, R, ma[i]); else o.hide(); });
      const on = spin && abs(spin.way) > 0;
      if (on) {
        const s = spin.way > 0 ? 1 : -1;
        const pts = arc(...R, ring, PI / 2 - s * 2.2, PI / 2 + s * 2.2, 30);
        const [e, b] = [pts.at(-1), pts.at(-3)];
        const d = [e[0] - b[0], e[1] - b[1]].map((q) => q / hypot(e[0] - b[0], e[1] - b[1]));
        const barb = (k) => [e[0] - 0.2 * d[0] + k * 0.11 * d[1], e[1] - 0.2 * d[1] - k * 0.11 * d[0]];
        turn.draw(pts.map((p) => [...p, 0.2]), [barb(1), e, barb(-1)].map((p) => [...p, 0.2]));
        stage.say(couple, spin.text);
        couple.position.set(R[0], R[1] + max(ring, 0) + 0.32, 0.2);
      } else turn.draw();
      stage.show(couple, !!on);
    },
  };
}
/** The picture's view, for a lab's list. */
export const pairView = (x0) => ({ label: 'Forces = ma', flat: true, dir: [0, 0, 1], at: [x0, 0.1, 0], w: 4.5, h: 3.05 });
