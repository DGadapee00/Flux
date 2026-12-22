/** Where the axis of the inertia lab stands. It walks across the body with the clock. No drawing here: problems use it. */
const { max, min } = Math;
export const WALK = 9;
/** Half the body's width: the axis walks from one side to the other. */
export const half = (s) => (s.kind === 'rod' ? s.length / 2 : s.kind === 'plate' ? s.plateW / 2 : s.radius);
export const xAt = (s, t = s.t) => half(s) * (2 * min(1, max(0, t / WALK)) - 1);
/** Put the axis at x to the right of the body's middle, and y above it. */
export function axisTo(s, x, y = 0) {
  s.t = (WALK * (min(1, max(-1, x / half(s))) + 1)) / 2;
  s.ay = y;
}
