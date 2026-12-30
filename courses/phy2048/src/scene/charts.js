/**
 * Bars that add up. Each row runs from one level to another, so a set of them can stand side by side, stack, or step
 * from a starting amount to a final one. No sums: a lab gives every level.
 */
import { createLines } from '@flux/shells/scene/bodies.js';
import { M } from '@flux/shells/scene/stage.js';
import { createFace } from './bodies.js';

/** `list` is `[[name, colour, css colour], …]`. `w` is a bar's width. `beside` puts each value to the right of its bar. */
export function createBars(stage, list, { w = 0.72, beside = false, rank = 6 } = {}) {
  const rows = list.map(([name, color, css]) => ({
    face: createFace(stage, { color, opacity: 0.62 }),
    name: stage.tag(name, { cls: 'part', color: css, rank: rank - 1, given: true }),
    value: stage.tag('', { cls: 'part', color: css, rank, answer: true }),
  }));
  const ground = createLines(stage, { width: 1.6, opacity: 0.6, most: 4 });
  const steps = createLines(stage, { color: M.white, width: 1.2, opacity: 0.4, answer: true, most: 20 });
  return {
    rows,
    /** Each row is `{ x, from, to, text, off }`. `y` is where zero sits and `k` how tall one unit is. `join` links each bar's end to the next. */
    draw(data, { y, k, x: [left, right], under = y - 0.28, join = false }) {
      ground.draw([[left, y], [right, y]]);
      const links = [];
      rows.forEach((r, i) => {
        const d = data[i];
        const on = !!d && !d.off;
        r.face.o.visible = on && Math.abs(d.to - d.from) * k > 0.004;
        stage.show(r.name, on && !beside);
        stage.show(r.value, on && d.text != null);
        if (!on) return;
        const [a, b] = [y + d.from * k, y + d.to * k];
        r.face.draw([[d.x - w / 2, a, 0.02], [d.x + w / 2, a, 0.02], [d.x + w / 2, b, 0.02], [d.x - w / 2, b, 0.02]]);
        r.name.position.set(d.x, under, 0);
        stage.say(r.value, d.text ?? '');
        const far = b >= a ? b + 0.2 : b - 0.2;
        r.value.position.set(d.x, far, 0);
        if (beside) {
          r.value.center.set(0, 0.5);
          r.value.position.set(d.x + w / 2 + 0.1, (a + b) / 2, 0);
        }
        const next = data.slice(i + 1).find((q) => q && !q.off);
        if (join && next) links.push([[d.x + w / 2, b, 0.02], [next.x - w / 2, b, 0.02]]);
      });
      steps.draw(...links);
    },
    hide() {
      for (const r of rows) { r.face.o.visible = false; stage.show(r.name, false); stage.show(r.value, false); }
      ground.draw(); steps.draw();
    },
  };
}
