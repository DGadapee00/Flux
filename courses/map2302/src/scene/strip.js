/**
 * A strip above the window for what is done to the system: a force, a switch or a drive. It shares
 * the window's time axis. Corners are drawn as corners, so the caller gives points and not samples.
 */
import { CSS, M, fatLine, updateFatLine } from './stage.js';

export function createStrip(stage, win, { base = 3, height = 1, z = 0, points = 96, color = M.gold, css = CSS.gold } = {}) {
  const ground = stage.add(fatLine([0, 0, 0, 0, 0, 0], { color: M.white, width: 1.2, opacity: 0.45 }));
  const line = stage.add(fatLine(new Array(points * 3).fill(0), { color, width: 3 }));
  const name = stage.tag('', { cls: 'part', color: css, rank: 5, given: true });
  const flat = new Float32Array(points * 3);
  let most = 1;
  const Y = (v) => base + (v / most) * height;
  return {
    Y, z, base, height, name, line,
    inv: (y) => ((y - base) / height) * most,
    scale(v) {
      most = v || 1;
    },
    /** `list` is [[t, value], …] in order of time. */
    draw(list, on = true) {
      ground.visible = on;
      line.visible = on;
      stage.show(name, on);
      if (!on) return;
      const [a, b] = win.at.x;
      updateFatLine(ground, [a, base, z, b, base, z]);
      for (let i = 0; i < points; i++) {
        const [t, v] = list[Math.min(i, list.length - 1)];
        flat.set([win.X(t), Y(v), z], i * 3);
      }
      updateFatLine(line, flat);
    },
  };
}

/** The corners of a signal made of steps: `[[at, size], …]` added up from `from` to `to`. */
export function corners(switches, from, to) {
  const out = [[from, 0]];
  let v = 0;
  for (const [at, size] of [...switches].sort((a, b) => a[0] - b[0])) {
    if (at > to) break;
    out.push([Math.max(at, from), v]);
    v += size;
    out.push([Math.max(at, from), Math.abs(v) < 1e-9 * Math.abs(size) ? 0 : v]);
  }
  out.push([to, v]);
  return out;
}
