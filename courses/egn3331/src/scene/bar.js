/**
 * A bar lying along x, for the two labs where every slice of it moves: the bar itself with slices ruled on it,
 * the walls that hold it, and two strips below that share its length, so what is under a slice belongs to it.
 * No sums: a lab gives every number.
 */
import { createLines } from '@flux/shells/scene/bodies.js';
import { M } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createArea } from '@flux/shells/scene/parts.js';
import { createPlate, sign } from './solid.js';

const SLICES = 13;

/** `x0` is the held end, `wide` the bar's drawn length and `y` its middle line. */
export function createBar(stage, { x0, wide, y, pieces = 2 }) {
  const line = (color, width, opacity, answer = false) => createLines(stage, { color, width, opacity, answer });
  const body = Array.from({ length: pieces }, () => createPlate(stage, { edge: 0 }));
  const tint = Array.from({ length: pieces }, () => createPlate(stage, { edge: 0, opacity: 0.45, z: 0.02, answer: true }));
  const rim = line(M.white, 1.8, 0.8);
  const now = line(M.white, 1.5, 0.55);
  const was = line(M.white, 1.2, 0.28, true);
  const wall = [line(M.white, 3, 0.8), line(M.white, 3, 0.8)];
  const hatch = [line(M.white, 1.3, 0.4), line(M.white, 1.3, 0.4)];
  return {
    x0, wide, y,
    /** `parts` is [{ a, b, ha, hb, stress }] in fractions of the length, with half-heights at its two ends. `move(f)` is how far a slice has gone, in scene units, and `most` the stress of full colour. */
    draw(parts, move, most) {
      const at = (f) => x0 + f * wide + move(f);
      const top = [];
      const low = [];
      body.forEach((o, i) => {
        const p = parts[i];
        o.show(!!p);
        tint[i].show(false);
        if (!p) return;
        const shape = [[at(p.a), y - p.ha], [at(p.b), y - p.hb], [at(p.b), y + p.hb], [at(p.a), y + p.ha]];
        o.draw(shape);
        top.push([at(p.a), y + p.ha, 0.06], [at(p.b), y + p.hb, 0.06]);
        low.push([at(p.a), y - p.ha, 0.06], [at(p.b), y - p.hb, 0.06]);
        if (Math.abs(p.stress) > 1e-3 * most) {
          tint[i].draw(shape);
          tint[i].paint(sign(p.stress)[0]);
          tint[i].face.material.opacity = 0.12 + 0.5 * Math.min(1, Math.abs(p.stress) / most);
        }
      });
      rim.draw([...top, ...low.reverse(), top[0]]);
      const half = (f) => { const p = parts.find((q) => f <= q.b + 1e-9) || parts.at(-1); return p.ha + ((p.hb - p.ha) * (f - p.a)) / (p.b - p.a || 1); };
      const cuts = Array.from({ length: SLICES }, (_, i) => (i + 1) / (SLICES + 1));
      now.draw(...cuts.map((f) => [[at(f), y - half(f), 0.05], [at(f), y + half(f), 0.05]]));
      was.draw(...[...cuts, 1].map((f) => [[x0 + f * wide, y - half(f) - 0.13, 0.04], [x0 + f * wide, y - half(f) - 0.03, 0.04]]), ...[...cuts, 1].map((f) => [[x0 + f * wide, y + half(f) + 0.03, 0.04], [x0 + f * wide, y + half(f) + 0.13, 0.04]]));
    },
    /** Wall `i` at x, hatched on the side `way`. */
    wall(i, x, way, tall = 0.62) {
      wall[i].draw([[x, y - tall, 0.1], [x, y + tall, 0.1]]);
      hatch[i].draw(...Array.from({ length: 7 }, (_, k) => { const v = y - tall + ((k + 0.5) * 2 * tall) / 7; return [[x, v + 0.09, 0.05], [x + 0.17 * way, v - 0.09, 0.05]]; }));
    },
  };
}

/**
 * A strip under the bar: a small window on its length whose name stands at its left end. `fill` is the red and
 * blue area of a stress or a strain, and `curve` is a white line.
 */
export function createStrip(stage, { x, y, name, unit, n = 3, foot = null }) {
  const map = createWindow(stage, { x: { name: '', at: x, n: 6, bare: !foot }, y: { name: '', at: y, n } });
  const title = stage.tag(name, { cls: 'part', rank: 5 });
  const units = Object.assign(document.createElement('span'), { className: 'unit', textContent: ` (${unit})` });
  title.element.append(units);
  title.position.set(x[0] - 0.45, y[1] + 0.26, 0);
  title.center.set(0, 0.5);
  const base = foot ? stage.tag(foot, { cls: 'part', rank: 4, x: (x[0] + x[1]) / 2, y: y[0] - 0.7 }) : null;
  const area = [M.red, M.blue].map((color) => createArea(stage, { n: 160, color, opacity: 0.5 }));
  const edge = createLines(stage, { color: M.white, width: 1.6, opacity: 0.6, answer: true, most: 170 });
  const zero = createLines(stage, { color: M.white, width: 1.6, opacity: 0.55 });
  let was = null;
  return {
    map, title, base,
    unit(text) { if (units.textContent !== ` (${text})`) units.textContent = ` (${text})`; },
    /** Numbers off in practice: a scale that fits the answer gives it away. */
    face(ctx) {
      if (ctx.blind !== was) map.label({ x: { bare: ctx.blind || !foot }, y: { bare: ctx.blind } });
      was = ctx.blind;
      map.face(ctx);
      zero.draw([[x[0], map.Y(0), 0.03], [x[1], map.Y(0), 0.03]]);
    },
    /** The area under `f` from 0 to `to`, red above the line and blue below. */
    fill(f, to) {
      const at = (u) => { const v = u * to; return [map.X(v), f(v)]; };
      area[0].draw((u) => { const [q, v] = at(u); return [q, map.Y(0), map.Y(Math.max(0, v)), 0.02]; });
      area[1].draw((u) => { const [q, v] = at(u); return [q, map.Y(0), map.Y(Math.min(0, v)), 0.02]; });
    },
    outline(f, to, n = 160) {
      edge.draw(Array.from({ length: n + 1 }, (_, i) => { const v = (i / n) * to; return [map.X(v), map.Y(f(v)), 0.04]; }));
    },
  };
}
