/**
 * Drawn sections of a metal's grains, to scale (EMA 3010, strength). A schematic: the shapes are chosen. The size of
 * the grains is not: a grain's average area is d², because each has one seed in a square of side d. The seeds are
 * fixed, so changing d zooms the pattern about the middle, and the grain in the middle stays there.
 */
const hash = (i, j, k) => {
  let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(k, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const JITTER = 0.78;
const near = { id: 0, gap: 0, far: 0, turn: 0, i: 0, j: 0 };

/** The grain that holds (x, y), measured in grain sizes from the middle: how far its edge and its seed are. */
export function grainAt(x, y, seed = 1) {
  const [ci, cj] = [Math.round(x), Math.round(y)];
  let [a, b, bi, bj] = [Infinity, Infinity, 0, 0];
  for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) {
    const mid = i === 0 && j === 0;
    const u = x - i - (mid ? 0 : JITTER * (hash(i, j, seed) - 0.5));
    const v = y - j - (mid ? 0 : JITTER * (hash(i, j, seed + 7) - 0.5));
    const d = u * u + v * v;
    if (d < a) { b = a; a = d; bi = i; bj = j; } else if (d < b) b = d;
  }
  near.far = Math.sqrt(a);
  near.gap = Math.sqrt(b) - near.far;
  near.turn = Math.PI * hash(bi, bj, seed + 13);
  near.id = hash(bi, bj, seed + 23);
  near.i = bi;
  near.j = bj;
  return near;
}

/**
 * A section `wide` micrometres across. After `draw`, `tone` is 0 to 1 for each grain, `ink` is 1 on lines, `fresh` is
 * 1 where the metal is new and `mid` is 1 in the grain in the middle.
 */
export function createGrains(nx, ny, wide) {
  const size = nx * ny;
  const [tone, ink] = [new Float32Array(size), new Float32Array(size)];
  const [fresh, mid] = [new Uint8Array(size), new Uint8Array(size)];
  const order = new Float32Array(size);
  const cell = wide / nx;
  const at = (k) => [((k % nx) + 0.5) * cell - wide / 2, (Math.floor(k / nx) + 0.5) * cell - (ny * cell) / 2];
  const wave = (x, y, turn, step) => {
    const v = y * Math.cos(turn) - x * Math.sin(turn);
    return ((v / step) % 1 + 1) % 1 < Math.min(0.5, (1.25 * cell) / step);
  };
  return {
    nx, ny, wide, tone, ink, fresh, mid,
    /** Even grains d across. Slip lines cross each grain, `step` apart, and end at its boundary. */
    even({ d, step = 9 }) {
      for (let k = 0; k < size; k++) {
        const [x, y] = at(k);
        const g = grainAt(x / d, y / d);
        tone[k] = g.id;
        mid[k] = g.i === 0 && g.j === 0 ? 1 : 0;
        fresh[k] = 0;
        const edge = g.gap * d < 1.5 * cell;
        ink[k] = edge ? 1 : d > 2 * step && wave(x, y, g.turn, step) ? 0.45 : 0;
      }
    },
    /**
     * Grains that were `old` across, stretched by a true strain e, with the share `X` of the area eaten by new grains
     * `d` across. `step` is how far apart the lines that stand for dislocations are drawn.
     */
    worked({ old, e, step, X, d }) {
      const [sx, sy] = [Math.exp(-e) / old, Math.exp(e / 2) / old];
      if (X > 0) for (let k = 0; k < size; k++) {
        const [x, y] = at(k);
        const g = grainAt(x / d, y / d, 3);
        order[k] = g.far + 0.55 * g.id;
      }
      const cut = X <= 0 ? -Infinity : X >= 1 - 0.5 / size ? Infinity : Float32Array.from(order).sort()[Math.floor(X * size)];
      for (let k = 0; k < size; k++) {
        const [x, y] = at(k);
        mid[k] = 0;
        if (X > 0 && order[k] < cut) {
          const g = grainAt(x / d, y / d, 3);
          fresh[k] = 1;
          tone[k] = g.id;
          ink[k] = g.gap * d < 1.5 * cell ? 1 : 0;
          continue;
        }
        const g = grainAt(x * sx, y * sy);
        fresh[k] = 0;
        tone[k] = g.id;
        const bend = 0.35 * step * Math.sin((2 * Math.PI * x) / (2.6 * step) + 9 * g.id);
        ink[k] = g.gap / sy < 1.7 * cell ? 1 : step < wide && wave(x, y + bend, g.turn, step) ? 0.7 : 0;
      }
    },
  };
}
