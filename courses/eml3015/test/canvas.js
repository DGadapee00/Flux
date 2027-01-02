/** A canvas recorder that tracks drawn text bounding boxes and draw mark count for clash/blind tests. */
export function recorder(w, h) {
  const texts = [];
  let marks = 0;
  const state = { font: '12px', textAlign: 'left', textBaseline: 'alphabetic' };
  const stack = [];
  const size = (font) => {
    const m = /(\d+(?:\.\d+)?)px/.exec(font || '12px');
    return m ? Number(m[1]) : 12;
  };
  const width = (t) => [...String(t)].length * size(state.font) * (/600|bold/.test(state.font) ? 0.56 : 0.52);
  const own = {
    save: () => stack.push({ ...state }),
    restore: () => Object.assign(state, stack.pop()),
    measureText: (t) => ({ width: width(t) }),
    fillText(t, x, y) {
      const s = String(t);
      if (!s.trim()) return;
      const W = width(s);
      const sz = size(state.font);
      const x0 = state.textAlign === 'center' ? x - W / 2 : state.textAlign === 'right' ? x - W : x;
      const y0 = state.textBaseline === 'middle' ? y - sz * 0.42 : state.textBaseline === 'top' ? y : y - sz * 0.72;
      const y1 = y0 + sz * 0.84;
      texts.push({ t: s, x0, x1: x0 + W, y0, y1 });
      marks++;
    },
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
  };
  const ctx = new Proxy(own, {
    get: (o, k) =>
      k in o
        ? o[k]
        : k in state
          ? state[k]
          : ['fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect'].includes(k)
            ? () => {
                marks++;
              }
            : () => {},
    set: (o, k, v) => {
      state[k] = v;
      return true;
    },
  });
  return {
    canvas: { clientWidth: w, clientHeight: h, width: 0, height: 0, dataset: {}, getContext: () => ctx },
    texts,
    marks: () => marks,
  };
}

/** Pairs of words that overlap, and words extending past the canvas bounds. */
export function clashes({ texts }, w, h) {
  const out = [];
  texts.forEach((a, i) => {
    if (a.x0 < -0.5 || a.x1 > w + 0.5 || a.y0 < -0.5 || a.y1 > h + 0.5) {
      out.push(`"${a.t}" leaves the picture (${Math.round(a.x0)},${Math.round(a.y0)}..${Math.round(a.x1)},${Math.round(a.y1)})`);
    }
    for (const b of texts.slice(0, i)) {
      if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) {
        out.push(`"${a.t}" on "${b.t}"`);
      }
    }
  });
  return out;
}
