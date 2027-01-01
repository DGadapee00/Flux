/**
 * Dragging in a flat lab. A lab's `hand` has `near(state, x, y)`, true when a press there picks the
 * bead up, and `move(state, x, y)`. Both take pixels on the plot canvas. Nothing can be held while the
 * answers are hidden.
 */
export function createPlotPointer({ plot, getLab, slice, blind, bump }) {
  let held = false;
  const at = (e) => {
    const r = plot.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const over = (e) => !blind() && !!getLab()?.hand?.near(slice(), ...at(e));
  plot.addEventListener('pointerdown', (e) => {
    if (e.button || !over(e)) return;
    held = true;
    plot.setPointerCapture(e.pointerId);
    plot.style.cursor = 'grabbing';
    e.preventDefault();
  });
  plot.addEventListener('pointermove', (e) => {
    if (!held) {
      if (e.pointerType === 'mouse') plot.style.cursor = over(e) ? 'grab' : '';
      return;
    }
    getLab().hand.move(slice(), ...at(e));
    bump();
  });
  const drop = () => {
    held = false;
    plot.style.cursor = '';
  };
  plot.addEventListener('pointerup', drop);
  plot.addEventListener('pointercancel', drop);
  return {
    get dragging() {
      return held;
    },
  };
}
